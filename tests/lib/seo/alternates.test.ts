jest.mock('@/i18n/routing', () => ({
  routing: {
    locales: ['en', 'ja', 'zh'],
    defaultLocale: 'en',
  },
}))

import { buildLocaleAlternates, getBaseUrl } from '@/lib/seo/alternates'

describe('seo alternates', () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL

  afterEach(() => {
    if (originalBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_BASE_URL
    } else {
      process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl
    }
  })

  it('strips trailing dots from NEXT_PUBLIC_BASE_URL hostname', () => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://www.mashiko-pottery.com./'
    expect(getBaseUrl()).toBe('https://www.mashiko-pottery.com')
    expect(buildLocaleAlternates('en', '/products')).toEqual({
      canonical: 'https://www.mashiko-pottery.com/en/products',
      languages: {
        en: 'https://www.mashiko-pottery.com/en/products',
        ja: 'https://www.mashiko-pottery.com/ja/products',
        zh: 'https://www.mashiko-pottery.com/zh/products',
      },
    })
  })
})
