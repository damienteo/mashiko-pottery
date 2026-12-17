import { readFileSync } from 'fs'
import { join } from 'path'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')

describe('ISR revalidation and caching guardrails', () => {
  it('uses a 7-day revalidate window on catalog ISR pages', () => {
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
      expect(read(file)).toMatch(/export const revalidate = 604800/)
    }
  })

  it('uses a 7-day revalidate window on catalog unstable_cache helpers', () => {
    const helpers = [
      'src/lib/catalog/products.ts',
      'src/lib/catalog/potters.ts',
      'src/lib/catalog/reviews.ts',
      'src/lib/catalog/fairStalls.ts',
    ]
    for (const file of helpers) {
      const src = read(file)
      expect(src).toMatch(/revalidate:\s*604800/)
      expect(src).not.toMatch(/revalidate:\s*3600/)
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

  it('disallows force-dynamic auth and account routes in robots.ts', () => {
    const robotsSrc = read('src/app/robots.ts')
    for (const route of [
      '/login',
      '/orders',
      '/profile',
      '/register/',
      '/reset-password',
      '/cart',
    ]) {
      expect(robotsSrc).toContain(`'${route}'`)
      expect(robotsSrc).toContain(`/\${locale}${route}`)
    }
  })

  it('does not stamp new Date() as lastModified on every sitemap regeneration', () => {
    const sitemapSrc = read('src/app/sitemap.ts')
    expect(sitemapSrc).not.toMatch(/new Date\(\)/)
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

  it('revalidates fair-map tag and paths on catalog mutations', () => {
    const revalidateSrc = read('src/lib/catalog/revalidate.ts')
    expect(revalidateSrc).toMatch(/revalidateTag\('fair-map', 'max'\)/)
    expect(revalidateSrc).toMatch(
      /revalidatePath\(`\/\$\{locale\}\/fair-map`\)/
    )
  })
})
