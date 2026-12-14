import type { MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'
import { safeListProductIds } from '@/lib/catalog/products'
import { safeListPotterIds } from '@/lib/catalog/potters'

export const revalidate = 3600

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
  priority: number,
  lastModified: Date
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [locale, `${baseUrl}/${locale}${path}`])
  )

  return routing.locales.map((locale) => ({
    url: `${baseUrl}/${locale}${path}`,
    lastModified,
    changeFrequency,
    priority,
    alternates: { languages },
  }))
}

import { getBaseUrl } from '@/lib/seo/alternates'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl()
  const lastModified = new Date()

  const [productIds, potterIds] = await Promise.all([
    safeListProductIds(),
    safeListPotterIds(),
  ])

  const staticEntries = PUBLIC_ROUTES.flatMap(
    ({ path, changeFrequency, priority }) =>
      localizedEntries(baseUrl, path, changeFrequency, priority, lastModified)
  )

  const productEntries = productIds.flatMap((id) =>
    localizedEntries(baseUrl, `/products/${id}`, 'weekly', 0.7, lastModified)
  )

  const potterEntries = potterIds.flatMap((id) =>
    localizedEntries(baseUrl, `/potters/${id}`, 'weekly', 0.7, lastModified)
  )

  return [...staticEntries, ...productEntries, ...potterEntries]
}
