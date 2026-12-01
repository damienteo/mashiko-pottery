import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { notFound } from 'next/navigation'
import {
  catalogForStaticPage,
  catalogForStaticPageWithBuildFallback,
  isProductionBuild,
  withCatalogGuard,
} from '@/lib/catalog/guard'
import { getCachedPotterById, safeListPotterIds } from '@/lib/catalog/potters'
import { emptyProductList, getCachedProductList } from '@/lib/catalog/products'
import { uniqueGalleryImages } from '@/lib/catalog/galleryImages'
import { localizedText } from '@/lib/catalog/serialize'
import {
  documentTitle,
  isNonEmptyText,
  trimAtBoundary,
} from '@/lib/catalog/trimAtBoundary'
import Gallery from '@/components/ui/Gallery'
import IntentLink from '@/components/ui/IntentLink'
import ProductGrid from '@/components/products/ProductGrid'
import PotterProductsCatalog from './PotterProductsCatalog'
import type { Locale } from '@/types/i18n'

export const revalidate = 60

export async function generateStaticParams() {
  const ids = await safeListPotterIds()
  return routing.locales.flatMap((locale) =>
    ids.map((id) => ({ locale, id: String(id) }))
  )
}

async function potterNotFoundMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'potter.notFound' })
  const title = t('title')
  const description = t('description')
  return {
    title,
    description,
    openGraph: { title, description },
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}): Promise<Metadata> {
  const { locale, id } = await params
  if (!routing.locales.includes(locale as 'en' | 'ja' | 'zh')) notFound()

  const idNum = Number(id)
  if (Number.isNaN(idNum)) {
    return potterNotFoundMetadata(locale)
  }

  let potter
  try {
    potter = await withCatalogGuard(() => getCachedPotterById(idNum))
  } catch (error) {
    if (!isProductionBuild()) {
      throw error
    }
    const t = await getTranslations({ locale, namespace: 'meta.potter' })
    return { title: t('title'), description: t('description') }
  }

  if (!potter) {
    return potterNotFoundMetadata(locale)
  }

  const tCommon = await getTranslations({ locale, namespace: 'common' })
  const tMeta = await getTranslations({ locale, namespace: 'meta.potter' })
  const name = localizedText(potter.name, locale)
  const title = documentTitle(name, tCommon('site.title'))
  const description =
    trimAtBoundary(localizedText(potter.bio, locale)) || tMeta('description')

  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
  }
}

export default async function PotterPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  setRequestLocale(locale)
  const typedLocale = locale as Locale
  const t = await getTranslations('potter')
  const tPotters = await getTranslations('potters')
  const tCommon = await getTranslations('common')
  const idNum = Number(id)
  if (Number.isNaN(idNum)) notFound()

  const [{ value: potter, buildFallback: potterBuildFallback }, products] =
    await Promise.all([
      catalogForStaticPageWithBuildFallback(
        () => getCachedPotterById(idNum),
        null
      ),
      catalogForStaticPage(
        () =>
          getCachedProductList(
            JSON.stringify({
              potterId: idNum,
              page: 1,
              limit: 20,
            })
          ),
        emptyProductList({ potterId: idNum, page: 1, limit: 20 })
      ),
    ])

  if (!potter) {
    if (potterBuildFallback) {
      return <p className="p-8 text-gray-500">{t('loading')}</p>
    }
    notFound()
  }

  const images = uniqueGalleryImages([
    potter.imageUrl,
    ...(Array.isArray(potter.photos) ? potter.photos : []),
  ])
  const galleryImages =
    images.length > 0 ? images : ['/images/potter-fallback.webp']
  const styleText = localizedText(potter.style, typedLocale)

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 text-xs sm:text-sm text-stone-500 dark:text-stone-400 flex items-center gap-2"
      >
        <IntentLink
          href={`/${typedLocale}`}
          className="hover:text-stone-800 dark:hover:text-stone-200"
        >
          {tCommon('site.title')}
        </IntentLink>
        <span aria-hidden="true">/</span>
        <IntentLink
          href={`/${typedLocale}/potters`}
          className="hover:text-stone-800 dark:hover:text-stone-200"
        >
          {tPotters('title')}
        </IntentLink>
        <span aria-hidden="true">/</span>
        <span className="text-stone-900 dark:text-stone-100 font-medium truncate">
          {potter.name[typedLocale]}
        </span>
      </nav>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start pb-10 border-b border-stone-200 dark:border-stone-800">
        <div className="w-full lg:h-full">
          <Gallery
            images={galleryImages}
            title={potter.name[typedLocale] || 'Potter'}
            imagePriority
          />
        </div>
        <div className="flex flex-col justify-center">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {isNonEmptyText(styleText) ? (
              <span className="inline-block rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-3 py-1 text-xs font-medium text-stone-700 dark:text-stone-300">
                {styleText.trim()}
              </span>
            ) : null}
            {potter.active === false ? (
              <span className="inline-block rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 px-3 py-1 text-xs font-medium text-amber-900 dark:text-amber-300">
                {t('inactiveStudio')}
              </span>
            ) : null}
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4">
            {potter.name[typedLocale]}
          </h1>
          <p className="text-stone-700 dark:text-stone-300 text-base sm:text-lg leading-relaxed">
            {potter.bio[typedLocale]}
          </p>
        </div>
      </div>

      <PotterProductsCatalog
        potterId={potter.id}
        potterName={potter.name[typedLocale]}
        locale={typedLocale}
        initialData={products}
        serverGrid={
          <ProductGrid
            products={products.products}
            locale={typedLocale}
            variant="compact"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6"
          />
        }
      />
    </div>
  )
}
