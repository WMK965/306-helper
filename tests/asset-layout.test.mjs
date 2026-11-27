import test from 'node:test'
import assert from 'node:assert/strict'
import {
  closeSync,
  existsSync,
  openSync,
  readFileSync,
  readdirSync,
  readSync,
  statSync,
} from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const SRC = join(ROOT, 'src')
const PUBLIC = join(ROOT, 'public')
const RESOURCES = join(ROOT, 'resources')
const SOURCE_EXTENSIONS = new Set(['.json', '.js', '.jsx', '.mjs'])
const IMAGE_EXTENSION_RE = /\.(?:avif|webp|jpe?g|png|gif|svg)$/i
const OLD_PREFIXES = ['site-assets/', 'shared/numeric-memory/', 'exams/']

function walkFiles(directory) {
  if (!existsSync(directory)) return []
  const files = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...walkFiles(path))
    else if (entry.isFile()) files.push(path)
  }
  return files
}

function toPosix(path) {
  return path.replaceAll('\\', '/')
}

function isFile(path) {
  try {
    return statSync(path).isFile()
  } catch {
    return false
  }
}

function isDirectory(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

function normalizeAssetReference(value) {
  return toPosix(String(value).trim())
    .replace(/^\.\/+/, '')
    .replace(/^\/+/, '')
    .replace(/^public\//, '')
}

function shouldSkipReference(value) {
  if (!value || /\s/.test(value)) return true
  if (/^(?:https?:|data:|blob:|\/\/)/i.test(value)) return true
  if (/[{}]/.test(value)) return true
  if (/(^|\/)output\//i.test(value)) return true
  return false
}

function makeReference(rawValue, sourceFile) {
  const value = rawValue.trim()
  if (!IMAGE_EXTENSION_RE.test(value) || shouldSkipReference(value)) return null
  const path = normalizeAssetReference(value)
  if (!path) return null
  return { path, rawValue: value, sourceFile: toPosix(relative(ROOT, sourceFile)) }
}

function collectJsonStrings(value, output) {
  if (typeof value === 'string') output.push(value)
  else if (Array.isArray(value)) {
    for (const item of value) collectJsonStrings(item, output)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectJsonStrings(item, output)
  }
}

function scanSourceFile(file) {
  const extension = extname(file).toLowerCase()
  const references = []
  if (extension === '.json') {
    const strings = []
    collectJsonStrings(JSON.parse(readFileSync(file, 'utf8')), strings)
    for (const value of strings) {
      const reference = makeReference(value, file)
      if (reference) references.push(reference)
    }
    return references
  }

  const text = readFileSync(file, 'utf8')
  const quotedImage = /(["'`])([^"'`\r\n]*?\.(?:avif|webp|png|jpe?g|gif|svg))\1/gi
  for (const match of text.matchAll(quotedImage)) {
    const reference = makeReference(match[2], file)
    if (reference) references.push(reference)
  }
  return references
}

const sourceFiles = walkFiles(SRC).filter(file => SOURCE_EXTENSIONS.has(extname(file).toLowerCase()))
const references = sourceFiles.flatMap(scanSourceFile)
const referenceGroups = new Map()
for (const reference of references) {
  const group = referenceGroups.get(reference.path) || { path: reference.path, sources: new Set(), rawValues: new Set() }
  group.sources.add(reference.sourceFile)
  group.rawValues.add(reference.rawValue)
  referenceGroups.set(reference.path, group)
}

function formatGroup(group) {
  return `${group.path} <- ${[...group.sources].join(', ')}`
}

test('static image references from src resolve in public or resources', t => {
  assert.ok(sourceFiles.length > 0, 'no src JSON/JS files were found')
  assert.ok(references.length > 0, 'no static image paths were found in src JSON/JS')
  t.diagnostic(`scanned ${sourceFiles.length} src files; ${references.length} occurrences; ${referenceGroups.size} unique image paths`)

  const failures = []
  for (const group of referenceGroups.values()) {
    const publicPath = join(PUBLIC, group.path)
    const resourcePath = join(RESOURCES, group.path)
    if (!isFile(publicPath) && !isFile(resourcePath)) failures.push(formatGroup(group))
  }
  assert.deepEqual(failures, [])
})

test('runtime image references stay in public and use AVIF', () => {
  const failures = []
  for (const group of referenceGroups.values()) {
    const publicPath = join(PUBLIC, group.path)
    const resourcePath = join(RESOURCES, group.path)
    if (!isFile(publicPath)) failures.push(`missing from public: ${formatGroup(group)}`)
    if (extname(group.path).toLowerCase() !== '.avif') failures.push(`not AVIF: ${formatGroup(group)}`)
    if (isFile(resourcePath)) failures.push(`runtime reference also resolves in resources: ${formatGroup(group)}`)
  }
  assert.deepEqual(failures, [])
})

test('all public images are AVIF with an AVIF BMFF signature', t => {
  const publicFiles = walkFiles(PUBLIC)
  const imageFiles = publicFiles.filter(file => IMAGE_EXTENSION_RE.test(extname(file)))
  assert.ok(imageFiles.length > 0, 'public contains no image files')
  t.diagnostic(`checked ${imageFiles.length} public image files`)

  const failures = []
  for (const file of imageFiles) {
    const relativePath = toPosix(relative(PUBLIC, file))
    if (extname(file).toLowerCase() !== '.avif') {
      failures.push(`non-AVIF file: ${relativePath}`)
      continue
    }

    const header = Buffer.alloc(64)
    let bytesRead = 0
    let descriptor
    try {
      descriptor = openSync(file, 'r')
      bytesRead = readSync(descriptor, header, 0, header.length, 0)
    } catch (error) {
      failures.push(`unreadable header: ${relativePath}: ${error.message}`)
      continue
    } finally {
      if (descriptor !== undefined) closeSync(descriptor)
    }

    const signature = header.subarray(0, bytesRead).toString('latin1')
    if (!signature.includes('ftypavif') && !signature.includes('ftypavis')) {
      failures.push(`missing ftypavif/ftypavis signature: ${relativePath}`)
    }
  }
  assert.deepEqual(failures, [])
})

test('asset delivery bundled prefixes exist, are non-empty, and contain only AVIF files', t => {
  const deliveryFile = join(SRC, 'data', 'asset-delivery.json')
  assert.ok(isFile(deliveryFile), 'src/data/asset-delivery.json is missing')
  const delivery = JSON.parse(readFileSync(deliveryFile, 'utf8'))
  assert.ok(Array.isArray(delivery.bundledPrefixes), 'bundledPrefixes must be an array')
  assert.ok(delivery.bundledPrefixes.length > 0, 'bundledPrefixes must not be empty')
  t.diagnostic(`checked ${delivery.bundledPrefixes.length} bundled prefixes`)

  const failures = []
  for (const rawPrefix of delivery.bundledPrefixes) {
    if (typeof rawPrefix !== 'string' || !rawPrefix.trim()) {
      failures.push(`invalid prefix: ${JSON.stringify(rawPrefix)}`)
      continue
    }

    const prefix = normalizeAssetReference(rawPrefix).replace(/\/?$/, '/')
    const directory = resolve(PUBLIC, prefix)
    if (directory !== PUBLIC && !directory.startsWith(`${PUBLIC}${sep}`)) {
      failures.push(`prefix escapes public: ${rawPrefix}`)
      continue
    }
    if (!isDirectory(directory)) {
      failures.push(`bundled directory missing: ${prefix}`)
      continue
    }

    const files = walkFiles(directory)
    if (files.length === 0) {
      failures.push(`bundled directory is empty: ${prefix}`)
      continue
    }
    for (const file of files) {
      if (extname(file).toLowerCase() !== '.avif') {
        failures.push(`non-AVIF bundled file: ${prefix}${toPosix(relative(directory, file))}`)
      }
    }
  }
  assert.deepEqual(failures, [])
})

test('runtime image references use none of the retired asset prefixes', () => {
  const failures = []
  for (const group of referenceGroups.values()) {
    const prefix = OLD_PREFIXES.find(candidate => group.path.startsWith(candidate))
    if (prefix) failures.push(`retired prefix "${prefix}": ${formatGroup(group)}`)
  }
  assert.deepEqual(failures, [])
})
