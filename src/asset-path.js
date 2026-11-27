export function normalizeAssetPath(path) {
  return String(path || '').replace(/^\/+/, '').replace(/^public\//, '')
}

export function assetPath(path) {
  if (!path) return path
  if (/^(data:|https?:)/.test(String(path))) return path
  const normalized = normalizeAssetPath(path)
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/?$/, '/')}${normalized}`
}
