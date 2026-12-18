import type { MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'
import { safeListPotterIds } from '@/lib/catalog/potters'
import { getBaseUrl } from '@/lib/seo/alternates'

export const revalidate = false

const PUBLIC_ROUTES = [
  { path: '', changeFrequency: 'weekly' as const, priority: 1 },
  { path: '/products', changeFrequency: 'daily' as const, priority: 0.9 },
  { path: '/potters', changeFrequency: 'weekly' as const, priority: 0.8 },
  { path: '/fair-map', changeFrequency: 'monthly' as const, priority: 0.5 },
  { path: '/about', changeFrequency: 'monthly' as const, priority: 0.6 },
  { path: '/faq', changeFrequency: 'monthly' as const, priority: 0.6 },
  { path: '/shipping', changeFrequency: 'monthly' as const, priority: 0.5 },
  { path: '/contact', changeFrequency: 'monthly' as const, priority: 0.5 },
  { path: '/privacy', changeFrequency: 'yearly' as const, priority: 0.3 },
  { path: '/terms', changeFrequency: 'yearly' as const, priority: 0.3 },
]

function localizedEntries(
  baseUrl: string,
  path: string,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  priority: number
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [locale, `${baseUrl}/${locale}${path}`])
  )

  return routing.locales.map((locale) => ({
    url: `${baseUrl}/${locale}${path}`,
    changeFrequency,
    priority,
    alternates: { languages },
  }))
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl()
  const potterIds = await safeListPotterIds()

  const staticEntries = PUBLIC_ROUTES.flatMap(
    ({ path, changeFrequency, priority }) =>
      localizedEntries(baseUrl, path, changeFrequency, priority)
  )

  const potterEntries = potterIds.flatMap((id) =>
    localizedEntries(baseUrl, `/potters/${id}`, 'weekly', 0.7)
  )

  // Individual demo product detail URLs (~6,000+ localized routes) are
  // intentionally omitted so fresh deploys do not trigger cold-cache ISR
  // crawl bursts across the entire demo catalog.
  return [...staticEntries, ...potterEntries]
}
