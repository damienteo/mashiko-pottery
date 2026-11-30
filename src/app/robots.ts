import type { MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  ).replace(/\/+$/, '')

  const disallow = [
    '/api/',
    '/admin/',
    '/seller/',
    ...routing.locales.flatMap((locale) => [
      `/${locale}/admin/`,
      `/${locale}/seller/`,
    ]),
  ]

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow,
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
