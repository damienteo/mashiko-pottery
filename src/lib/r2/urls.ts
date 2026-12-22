const DEFAULT_R2_HOST = 'pottery-media.damienteo.com'

function getConfiguredR2Host(): string | null {
  const raw = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim()
  if (!raw) return null
  try {
    return new URL(raw).hostname
  } catch {
    return null
  }
}

/**
 * Returns true if `src` points to our Cloudflare R2 media bucket (either via
 * the configured `NEXT_PUBLIC_R2_PUBLIC_URL` custom domain or the default R2
 * custom domain / `.r2.dev`).
 */
export function isR2MediaUrl(src: string): boolean {
  if (!src.startsWith('http://') && !src.startsWith('https://')) {
    return false
  }
  try {
    const { hostname } = new URL(src)
    const configured = getConfiguredR2Host()
    if (configured && hostname === configured) return true
    if (hostname === DEFAULT_R2_HOST) return true
    if (hostname.endsWith('.r2.dev')) return true
    return false
  } catch {
    return false
  }
}

/**
 * Maps a full-size pre-generated R2 WebP URL (`.../<key>.webp`) to its static
 * 400px thumbnail sibling (`.../<key>__thumb.webp`).
 *
 * Non-R2 URLs (local assets, data/blob URLs, or already-thumb URLs) are
 * returned unchanged.
 */
export function toR2ThumbUrl(url: string): string {
  if (!url || !isR2MediaUrl(url)) return url
  if (url.endsWith('__thumb.webp')) return url
  if (url.endsWith('.webp')) {
    return `${url.slice(0, -'.webp'.length)}__thumb.webp`
  }
  return url
}
