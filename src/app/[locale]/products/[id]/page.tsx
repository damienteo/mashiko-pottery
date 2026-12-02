import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import {
  catalogForStaticPage,
  catalogForStaticPageWithBuildFallback,
  isProductionBuild,
  withCatalogGuard,
} from '@/lib/catalog/guard'
import {
  emptyProductList,
  getCachedProductById,
  getCachedProductList,
} from '@/lib/catalog/products'
import { getCachedPotterById } from '@/lib/catalog/potters'
import { getCachedProductReviews } from '@/lib/catalog/reviews'
import { localizedText } from '@/lib/catalog/serialize'
import { documentTitle, trimAtBoundary } from '@/lib/catalog/trimAtBoundary'
import { pickRelatedProducts } from '@/lib/catalog/relatedProducts'
import ProductDetails from '@/components/products/ProductDetails'
import ViewItemBeacon from '@/components/analytics/ViewItemBeacon'
import JsonLd from '@/components/seo/JsonLd'
import { buildLocaleAlternates, getBaseUrl } from '@/lib/seo/alternates'
import type { Locale } from '@/types/i18n'

export const revalidate = 3600
export const dynamicParams = true

export function generateStaticParams() {
  // On-demand ISR: render and cache product pages on first visit instead of
  // pre-building 2,100+ locale/product pages on every deploy.
  return []
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}): Promise<Metadata> {
  const { locale, id } = await params
  const tNotFound = await getTranslations({
    locale,
    namespace: 'product.notFound',
  })
  const tCommon = await getTranslations({ locale, namespace: 'common' })
  const brand = tCommon('site.title')
  const idNum = Number(id)
  if (Number.isNaN(idNum)) {
    return { title: tNotFound('title'), description: tNotFound('description') }
  }

  let product
  try {
    product = await withCatalogGuard(() => getCachedProductById(idNum))
  } catch (error) {
    if (!isProductionBuild()) {
      throw error
    }
    return { title: brand }
  }
  if (!product) {
    return { title: tNotFound('title'), description: tNotFound('description') }
  }

  const titleText = localizedText(product.title, locale)
  const description = trimAtBoundary(localizedText(product.description, locale))
  const title = documentTitle(titleText, brand)
  const images = [product.mainImage, ...(product.photos ?? [])].filter(
    (url): url is string => Boolean(url)
  )

  return {
    title,
    description,
    alternates: buildLocaleAlternates(locale, `/products/${product.id}`),
    openGraph: {
      title,
      description,
      images: images.map((url) => ({ url })),
    },
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  setRequestLocale(locale)
  const typedLocale = locale as Locale
  const idNum = Number(id)
  if (Number.isNaN(idNum)) notFound()

  const { value: product, buildFallback: productBuildFallback } =
    await catalogForStaticPageWithBuildFallback(
      () => getCachedProductById(idNum),
      null
    )
  const [potter, related, reviewsSummary] =
    product?.potterId != null
      ? await Promise.all([
          catalogForStaticPage(
            () => getCachedPotterById(product.potterId),
            null
          ),
          catalogForStaticPage(
            () =>
              getCachedProductList(
                JSON.stringify({
                  potterId: product.potterId,
                  page: 1,
                  limit: 9,
                })
              ),
            emptyProductList({
              potterId: product.potterId,
              page: 1,
              limit: 9,
            })
          ),
          catalogForStaticPage(() => getCachedProductReviews(idNum), {
            reviews: [],
            count: 0,
            averageRating: 0,
          }),
        ])
      : [null, null, { reviews: [], count: 0, averageRating: 0 }]

  if (!product) {
    if (productBuildFallback) {
      const tCommon = await getTranslations('common')
      return <p className="p-8 text-gray-500">{tCommon('loading')}</p>
    }
    notFound()
  }

  const relatedProducts = pickRelatedProducts(
    related?.products ?? [],
    product.id
  )

  const baseUrl = getBaseUrl()
  const productUrl = `${baseUrl}/${typedLocale}/products/${product.id}`
  const productName = localizedText(product.title, typedLocale)
  const productDescription = trimAtBoundary(
    localizedText(product.description, typedLocale)
  )
  const potterName = potter
    ? localizedText(potter.name, typedLocale)
    : 'Mashiko Pottery'
  const productImages = [product.mainImage, ...(product.photos ?? [])].filter(
    (url): url is string => Boolean(url)
  )

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName,
    description: productDescription,
    image: productImages,
    sku: `MP-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: potterName,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'JPY',
      price: product.price,
      availability:
        typeof product.stock === 'number' && product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${baseUrl}/${typedLocale}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: `${baseUrl}/${typedLocale}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: productName,
        item: productUrl,
      },
    ],
  }

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ViewItemBeacon
        id={product.id}
        title={product.title[typedLocale]}
        price={product.price}
        category={product.category}
      />
      <ProductDetails
        product={product}
        locale={typedLocale}
        potter={potter}
        relatedProducts={relatedProducts}
        initialReviews={reviewsSummary.reviews}
        initialAverageRating={reviewsSummary.averageRating}
      />
    </>
  )
}
