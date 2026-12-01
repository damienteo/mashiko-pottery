import { routing } from '@/i18n/routing'

const DEFAULT_BASE_URL = 'https://www.mashiko-pottery.com'

export function getBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_BASE_URL || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ''
  )
}

/**
 * Builds canonical and hreflang `alternates` metadata for a localized route.
 * `pathname` should start with `/` (e.g. `'/products'`) or be `''` for the home page.
 */
export function buildLocaleAlternates(locale: string, pathname = '') {
  const baseUrl = getBaseUrl()
  const normalizedPath = pathname
    ? pathname.startsWith('/')
      ? pathname
      : `/${pathname}`
    : ''

  return {
    canonical: `${baseUrl}/${locale}${normalizedPath}`,
    languages: Object.fromEntries(
      routing.locales.map((loc) => [loc, `${baseUrl}/${loc}${normalizedPath}`])
    ),
  }
}
