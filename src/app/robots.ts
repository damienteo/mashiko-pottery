import type { MetadataRoute } from 'next'
import { routing } from '@/i18n/routing'

const BLOCKED_BOTS = [
  'GPTBot',
  'ChatGPT-User',
  'CCBot',
  'Bytespider',
  'ClaudeBot',
  'anthropic-ai',
  'AhrefsBot',
  'SemrushBot',
  'DotBot',
  'MJ12bot',
  'PetalBot',
  'BLEXBot',
  'DataForSeoBot',
]

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  ).replace(/\/+$/, '')

  const disallow = [
    '/api/',
    '/admin/',
    '/seller/',
    '/login',
    '/orders',
    '/profile',
    '/register/',
    '/reset-password',
    '/cart',
    '/products/',
    ...routing.locales.flatMap((locale) => [
      `/${locale}/admin/`,
      `/${locale}/seller/`,
      `/${locale}/login`,
      `/${locale}/orders`,
      `/${locale}/profile`,
      `/${locale}/register/`,
      `/${locale}/reset-password`,
      `/${locale}/cart`,
      `/${locale}/products/`,
    ]),
  ]

  return {
    rules: [
      {
        userAgent: BLOCKED_BOTS,
        disallow: '/',
      },
      {
        userAgent: '*',
        allow: '/',
        disallow,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
