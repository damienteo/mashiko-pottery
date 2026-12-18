import { readFileSync } from 'fs'
import { join } from 'path'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')

describe('ISR revalidation and caching guardrails', () => {
  it('uses pure on-demand ISR (revalidate = false) on catalog pages and sitemap', () => {
    const pages = [
      'src/app/[locale]/page.tsx',
      'src/app/[locale]/products/page.tsx',
      'src/app/[locale]/products/[id]/page.tsx',
      'src/app/[locale]/potters/page.tsx',
      'src/app/[locale]/potters/[id]/page.tsx',
      'src/app/[locale]/fair-map/page.tsx',
      'src/app/sitemap.ts',
    ]
    for (const file of pages) {
      expect(read(file)).toMatch(/export const revalidate = false/)
    }
  })

  it('uses on-demand tag revalidation (revalidate: false) on catalog unstable_cache helpers', () => {
    const helpers = [
      'src/lib/catalog/products.ts',
      'src/lib/catalog/potters.ts',
      'src/lib/catalog/reviews.ts',
      'src/lib/catalog/fairStalls.ts',
    ]
    for (const file of helpers) {
      const src = read(file)
      expect(src).toMatch(/revalidate:\s*false/)
      expect(src).not.toMatch(/revalidate:\s*\d+/)
    }
  })

  it('keeps the purely static glazes page without time-based ISR', () => {
    expect(read('src/app/[locale]/glazes/page.tsx')).not.toMatch(
      /export const revalidate/
    )
  })

  it('disables next-intl localeCookie so static pages do not emit Set-Cookie', () => {
    expect(read('src/i18n/routing.ts')).toMatch(/localeCookie:\s*false/)
  })

  it('excludes robots.txt and sitemap.xml from proxy matcher', () => {
    const proxySrc = read('src/proxy.ts')
    expect(proxySrc).toContain('robots\\\\.txt')
    expect(proxySrc).toContain('sitemap\\\\.xml')
  })

  it('disallows force-dynamic routes, product detail pages, and heavy scrapers in robots.ts', () => {
    const robotsSrc = read('src/app/robots.ts')
    for (const route of [
      '/login',
      '/orders',
      '/profile',
      '/register/',
      '/reset-password',
      '/cart',
      '/products/',
    ]) {
      expect(robotsSrc).toContain(`'${route}'`)
      expect(robotsSrc).toContain(`/\${locale}${route}`)
    }
    for (const bot of ['GPTBot', 'CCBot', 'Bytespider', 'AhrefsBot']) {
      expect(robotsSrc).toContain(`'${bot}'`)
    }
  })

  it('omits individual product URLs and synthetic new Date() lastModified from sitemap.ts', () => {
    const sitemapSrc = read('src/app/sitemap.ts')
    expect(sitemapSrc).not.toMatch(/new Date\(\)/)
    expect(sitemapSrc).not.toMatch(/safeListProductIds/)
    expect(sitemapSrc).not.toMatch(/\/products\/\$\{id\}/)
  })

  it('sets 1h CDN Cache-Control on public catalog GET API routes', () => {
    const apiRoutes = [
      'src/app/api/products/route.ts',
      'src/app/api/products/[id]/route.ts',
      'src/app/api/potters/route.ts',
      'src/app/api/potters/[id]/route.ts',
      'src/app/api/reviews/route.ts',
    ]
    for (const file of apiRoutes) {
      expect(read(file)).toMatch(
        /s-maxage=3600,\s*stale-while-revalidate=86400/
      )
    }
  })

  it('uses per-item tags and invalidates fair-map on catalog mutations', () => {
    const revalidateSrc = read('src/lib/catalog/revalidate.ts')
    expect(revalidateSrc).toMatch(
      /revalidateTag\(`product-\$\{options\.productId\}`/
    )
    expect(revalidateSrc).toMatch(
      /revalidateTag\(`potter-\$\{options\.potterId\}`/
    )
    expect(revalidateSrc).toMatch(/revalidateTag\('fair-map', 'max'\)/)
    expect(revalidateSrc).toMatch(
      /revalidatePath\(`\/\$\{locale\}\/fair-map`\)/
    )
  })
})
