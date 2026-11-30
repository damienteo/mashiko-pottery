import { isSafeRelativeCallback } from '@/lib/i18n/callback'

/**
 * Build a full callback URL (`<origin>/api/auth/callback?next=...`) so Supabase
 * PKCE magic-link and confirmation redirects exchange the auth code for SSR cookies
 * and land safely on the requested relative destination.
 */
export function buildEmailRedirectUrl(
  origin: string,
  callback?: string,
  defaultPath = '/ja'
): string {
  const url = new URL('/api/auth/callback', origin)
  const fallback = isSafeRelativeCallback(defaultPath) ? defaultPath : '/'
  if (callback && isSafeRelativeCallback(callback)) {
    url.searchParams.set('next', callback)
  } else {
    url.searchParams.set('next', fallback)
  }
  return url.toString()
}
