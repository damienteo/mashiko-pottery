import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildLocaleAlternates } from '@/lib/seo/alternates'
import { catalogForStaticPage } from '@/lib/catalog/guard'
import { emptyProductList, getCachedProductList } from '@/lib/catalog/products'
import { emptyPotterList, getCachedPotterList } from '@/lib/catalog/potters'
import { localizedText } from '@/lib/catalog/serialize'
import { slimProductForLocale } from '@/lib/catalog/slimPayload'
import ProductGrid from '@/components/products/ProductGrid'
import ProductsCatalog from './ProductsCatalog'
import type { Locale } from '@/types/i18n'

export const revalidate = false

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({
    locale,
    namespace: 'meta.products',
  })
  const title = t('title')
  const description = t('description')
  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, '/products'),
    openGraph: {
      title,
      description,
    },
  }
}

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const typedLocale = locale as Locale

  const query = { page: 1, limit: 12 }
  const potterQuery = { page: 1, limit: 50, includeProducts: false as const }
  const [initialData, pottersData] = await Promise.all([
    catalogForStaticPage(
      () => getCachedProductList(JSON.stringify(query)),
      emptyProductList(query)
    ),
    catalogForStaticPage(
      () => getCachedPotterList(JSON.stringify(potterQuery)),
      emptyPotterList(potterQuery)
    ),
  ])

  const potterOptions = pottersData.potters.map((p) => ({
    id: p.id,
    name: localizedText(p.name, typedLocale) || `Studio #${p.id}`,
  }))

  const slimInitialData = {
    ...initialData,
    products: initialData.products.map((p) =>
      slimProductForLocale(p, typedLocale)
    ),
  }

  return (
    <ProductsCatalog
      initialData={slimInitialData}
      locale={typedLocale}
      potters={potterOptions}
      serverGrid={
        <ProductGrid
          products={slimInitialData.products}
          locale={typedLocale}
          variant="compact"
          prioritizeFirstRow
        />
      }
    />
  )
}
