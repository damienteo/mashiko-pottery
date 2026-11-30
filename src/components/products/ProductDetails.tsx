import SmartImage from '@/components/ui/SmartImage'
import IntentLink from '@/components/ui/IntentLink'

import type { Product } from '@/types/product'
import type { Locale } from '@/types/i18n'
import type { Potter } from '@/types/potter'
import { formatYen } from '@/utils/format'
import { getTranslations } from 'next-intl/server'
import Gallery from '@/components/ui/Gallery'
import { uniqueGalleryImages } from '@/lib/catalog/galleryImages'
import { localizedText } from '@/lib/catalog/serialize'
import { isNonEmptyText } from '@/lib/catalog/trimAtBoundary'
import { productCategoryLabel } from '@/constants/productCategories'
import AddToCartControls from '@/components/products/AddToCartControls'

const formatNum = (n: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)

const compactNumber = (n?: number) =>
  Number.isFinite(n) ? (n as number) : undefined

interface ProductDetailsProps {
  product: Product
  locale: Locale
  imagePriority?: boolean
  potter?: Potter | null
  relatedProducts?: Product[]
}

export default async function ProductDetails({
  product,
  locale,
  imagePriority = true,
  potter,
  relatedProducts,
}: ProductDetailsProps) {
  const t = await getTranslations('product')
  const tCategory = await getTranslations('products.categories')

  const images = uniqueGalleryImages([
    product.mainImage,
    ...(product.photos ?? []),
  ])

  const title = product.title[locale]
  const soldOut = product.stock === 0
  const styleText = localizedText(potter?.style, locale)

  const L = compactNumber(product.lengthCm)
  const W = compactNumber(product.widthCm)
  const H = compactNumber(product.heightCm)
  const dimParts = [L, W, H]
    .filter((v): v is number => typeof v === 'number')
    .map((v) => formatNum(v, locale))
  const dimensionsStr = dimParts.length
    ? `${dimParts.join(' × ')} ${t('unitCm')}`
    : null
  const weightStr =
    typeof product.weight === 'number'
      ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(product.weight)} ${t('unitG')}`
      : null
  const leadTimeStr =
    typeof product.leadTimeDays === 'number' && product.leadTimeDays > 0
      ? t('leadTimeValue', { days: product.leadTimeDays })
      : null

  return (
    <>
      <div className="px-4 pt-6 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <nav
          aria-label={t('breadcrumb')}
          className="text-sm text-gray-500 dark:text-stone-400"
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <IntentLink
                href={`/${locale}`}
                className="hover:text-gray-800 dark:hover:text-stone-200"
              >
                {t('home')}
              </IntentLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <IntentLink
                href={`/${locale}/products`}
                className="hover:text-gray-800 dark:hover:text-stone-200"
              >
                {t('products')}
              </IntentLink>
            </li>
            {product.category && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <IntentLink
                    href={`/${locale}/products?category=${encodeURIComponent(product.category)}`}
                    className="hover:text-gray-800 dark:hover:text-stone-200"
                  >
                    {productCategoryLabel(tCategory, product.category)}
                  </IntentLink>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li
              aria-current="page"
              className="text-gray-900 dark:text-stone-100 font-medium truncate"
            >
              {title}
            </li>
          </ol>
        </nav>
      </div>

      <div className="px-4 pt-4 pb-6 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8 lg:pt-8 lg:pb-10 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Left column: images and thumbnails */}
        <div>
          <Gallery
            images={images}
            title={title}
            imagePriority={imagePriority}
          />
        </div>

        {/* Right column: sticky purchase & spec panel */}
        <div className="md:sticky md:top-24">
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
            {title}
          </h1>
          <div className="text-xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums mb-3">
            {formatYen(product.price)}
          </div>
          {soldOut ? (
            <p className="mb-4 inline-block rounded bg-stone-900 dark:bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-white dark:text-stone-900">
              {t('soldOut')}
            </p>
          ) : typeof product.stock === 'number' && product.stock > 0 ? (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:text-stone-300 tabular-nums">
                {t('inStock', { count: product.stock })}
              </span>
              {product.stock === 1 && (
                <span className="text-xs font-medium text-[#9A4D2A] dark:text-[#d47b52]">
                  {t('oneOfAKind')}
                </span>
              )}
            </div>
          ) : null}
          <AddToCartControls
            productId={product.id}
            title={title}
            price={product.price}
            image={images[0] ?? ''}
            stock={product.stock}
          />
          <p className="mb-5 text-xs text-stone-600 dark:text-stone-300 rounded-md border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-[#201d1a] px-3.5 py-2.5">
            {t('insuredPackagingNote')}
          </p>
          <p className="mb-6 text-stone-700 dark:text-stone-300 text-left leading-relaxed">
            {product.description[locale]}
          </p>
          {(dimensionsStr || weightStr || leadTimeStr) && (
            <section aria-labelledby="specs-heading">
              <h2 id="specs-heading" className="sr-only">
                {t('specs')}
              </h2>
              <dl className="divide-y divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800 text-sm text-stone-700 dark:text-stone-300">
                {dimensionsStr && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {t('dimensions')}
                    </dt>
                    <dd className="font-medium tabular-nums text-right">
                      {dimensionsStr}
                    </dd>
                  </div>
                )}
                {weightStr && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {t('weight')}
                    </dt>
                    <dd className="font-medium tabular-nums text-right">
                      {weightStr}
                    </dd>
                  </div>
                )}
                {leadTimeStr && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {t('leadTime')}
                    </dt>
                    <dd className="font-medium text-right">{leadTimeStr}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
          {(product.category || (product.tags && product.tags.length > 0)) && (
            <section aria-labelledby="metadata-heading" className="mb-4">
              <h2 id="metadata-heading" className="sr-only">
                {t('metadata')}
              </h2>
              <dl className="divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800 text-sm text-stone-700 dark:text-stone-300">
                {product.category && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {t('category')}
                    </dt>
                    <dd className="font-medium text-right">
                      {productCategoryLabel(tCategory, product.category)}
                    </dd>
                  </div>
                )}
                {product.tags && product.tags.length > 0 && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400">
                      {t('tags')}
                    </dt>
                    <dd className="text-right">{product.tags.join(', ')}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>

      {(potter || (relatedProducts && relatedProducts.length > 0)) && (
        <div className="px-4 pb-10 sm:px-6 lg:px-8 max-w-5xl mx-auto">
          {potter && (
            <section
              aria-labelledby="potter-heading"
              className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#201d1a] p-5 sm:p-6"
            >
              <h2
                id="potter-heading"
                className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-3"
              >
                {t('aboutPotter', { default: 'About the potter' })}
              </h2>
              <IntentLink
                href={`/${locale}/potters/${potter.id}`}
                className="group flex items-start gap-4"
              >
                {potter.imageUrl && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-stone-200 dark:bg-stone-800">
                    <SmartImage
                      src={potter.imageUrl}
                      alt={potter.name[locale] || 'Potter'}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
                      {potter.name[locale]}
                    </div>
                    <span className="text-xs font-medium text-[#9A4D2A] dark:text-[#d47b52] group-hover:underline">
                      {t('viewStudio')}
                    </span>
                  </div>
                  {isNonEmptyText(styleText) ? (
                    <div className="mt-1 inline-block rounded-full bg-stone-200/70 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:text-stone-300">
                      {styleText.trim()}
                    </div>
                  ) : null}
                  {potter.bio?.[locale] && (
                    <p className="mt-2 text-sm text-stone-700 dark:text-stone-300 line-clamp-3 text-left leading-relaxed">
                      {potter.bio[locale].replace(/\s+/g, ' ').trim()}
                    </p>
                  )}
                </div>
              </IntentLink>
            </section>
          )}

          {relatedProducts && relatedProducts.length > 0 && (
            <section aria-labelledby="related-heading" className="pt-8">
              <h2
                id="related-heading"
                className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-3"
              >
                {t('moreFromThisPotter', { default: 'More from this potter' })}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {relatedProducts.slice(0, 8).map((rp) => {
                  const rpTitle = rp.title[locale]
                  const rpImg = rp.mainImage || (rp.photos?.[0] ?? '')
                  return (
                    <IntentLink
                      key={rp.id}
                      href={`/${locale}/products/${rp.id}`}
                      className="group block"
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded bg-stone-100 dark:bg-stone-800">
                        {rpImg && (
                          <SmartImage
                            src={rpImg}
                            alt={rpTitle || 'Product image'}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
                            priority={false}
                          />
                        )}
                      </div>
                      <div className="mt-2 text-sm font-medium text-stone-900 dark:text-stone-100 line-clamp-1">
                        {rpTitle}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-stone-400">
                        {formatYen(rp.price)}
                      </div>
                    </IntentLink>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  )
}
