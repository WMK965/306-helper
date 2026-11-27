import delivery from './data/asset-delivery.json'

const BUNDLED_PREFIXES = delivery.bundledPrefixes

export function normalizeAssetPath(path) {
  return String(path || '').replace(/^\/+/, '').replace(/^public\//, '')
}

export function isBundledAsset(path) {
  const normalized = normalizeAssetPath(path)
  return BUNDLED_PREFIXES.some(prefix => normalized.startsWith(prefix))
}

export function assetPath(path) {
  if (!path) return path
  if (/^(data:|https?:)/.test(String(path))) return path
  const normalized = normalizeAssetPath(path)
  const base = isBundledAsset(normalized)
    ? (import.meta.env.BASE_URL || '/')
    : (import.meta.env.VITE_ASSET_BASE || import.meta.env.BASE_URL || '/')
  return `${base.replace(/\/?$/, '/')}${normalized}`
}
