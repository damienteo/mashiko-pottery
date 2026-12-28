import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildLocaleAlternates } from '@/lib/seo/alternates'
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
import { slimProductForLocale } from '@/lib/catalog/slimPayload'
import { isNonEmptyText, trimAtBoundary } from '@/lib/catalog/trimAtBoundary'
import Gallery from '@/components/ui/Gallery'
import Breadcrumb from '@/components/ui/Breadcrumb'
import ViewPotterBeacon from '@/components/analytics/ViewPotterBeacon'
import ProductGrid from '@/components/products/ProductGrid'
import FollowPotterCard from '@/components/potters/FollowPotterCard'
import PotterProductsCatalog from './PotterProductsCatalog'
import type { Locale } from '@/types/i18n'

export const revalidate = false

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

  const tMetaRoot = await getTranslations({ locale, namespace: 'meta' })
  const tMeta = await getTranslations({ locale, namespace: 'meta.potter' })
  const name = localizedText(potter.name, locale)
  const ogTitle = name
    ? tMetaRoot('titleTemplate').replace('%s', name)
    : tMetaRoot('home.title')
  const description =
    trimAtBoundary(localizedText(potter.bio, locale)) || tMeta('description')

  return {
    title: name || undefined,
    description,
    alternates: buildLocaleAlternates(locale, `/potters/${potter.id}`),
    openGraph: {
      title: ogTitle,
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
  const tProduct = await getTranslations('product')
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
              limit: 12,
            })
          ),
        emptyProductList({ potterId: idNum, page: 1, limit: 12 })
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

  const slimProducts = {
    ...products,
    products: products.products.map((p) =>
      slimProductForLocale(p, typedLocale)
    ),
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <ViewPotterBeacon id={potter.id} name={potter.name[typedLocale]} />
      <Breadcrumb
        items={[
          { label: tProduct('home'), href: `/${typedLocale}` },
          { label: tPotters('title'), href: `/${typedLocale}/potters` },
          { label: potter.name[typedLocale] },
        ]}
        className="mb-4"
      />
      <div
        role="note"
        className="mb-6 rounded-lg border border-amber-300/70 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-950 dark:text-amber-200 leading-relaxed"
      >
        {tPotters('sampleDataNotice')}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-12 border-b border-stone-200 dark:border-stone-800">
        <div className="lg:col-span-5 w-full">
          <Gallery
            images={galleryImages}
            title={potter.name[typedLocale] || 'Potter'}
            imagePriority
          />
        </div>
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-2">
            {t('studioEyebrow')}
          </p>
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
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4 leading-tight">
            {potter.name[typedLocale]}
          </h1>
          <p className="text-stone-700 dark:text-stone-300 text-base sm:text-lg leading-relaxed mb-6">
            {potter.bio[typedLocale]}
          </p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#201d1a] p-4 text-xs">
            <div>
              <dt className="text-stone-500 dark:text-stone-400 mb-0.5">
                {t('locationLabel')}
              </dt>
              <dd className="font-semibold text-stone-900 dark:text-stone-100">
                {t('locationValue')}
              </dd>
            </div>
            {isNonEmptyText(styleText) && (
              <div>
                <dt className="text-stone-500 dark:text-stone-400 mb-0.5">
                  {t('specialtyLabel')}
                </dt>
                <dd className="font-semibold text-stone-900 dark:text-stone-100 line-clamp-2">
                  {styleText.trim()}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-stone-500 dark:text-stone-400 mb-0.5">
                {t('worksCountLabel')}
              </dt>
              <dd className="font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                {t('worksCountValue', { count: products.pagination.total })}
              </dd>
            </div>
            <div>
              <dt className="text-stone-500 dark:text-stone-400 mb-0.5">
                {t('shippingLabel')}
              </dt>
              <dd className="font-semibold text-stone-900 dark:text-stone-100">
                {t('shippingValue')}
              </dd>
            </div>
          </dl>
          <FollowPotterCard
            potterId={potter.id}
            potterName={potter.name[typedLocale]}
          />
        </div>
      </div>

      <div id="works" className="scroll-mt-24">
        <PotterProductsCatalog
          potterId={potter.id}
          potterName={potter.name[typedLocale]}
          locale={typedLocale}
          initialData={slimProducts}
          serverGrid={
            <ProductGrid
              products={slimProducts.products}
              locale={typedLocale}
              variant="compact"
            />
          }
        />
      </div>
    </div>
  )
}
