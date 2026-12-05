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
import CareAccordion from '@/components/products/CareAccordion'
import FavoriteButton from '@/components/products/FavoriteButton'
import FollowPotterCard from '@/components/potters/FollowPotterCard'
import ScaleReference from '@/components/products/ScaleReference'
import ApproxPrice from '@/components/currency/ApproxPrice'
import ProductReviews, {
  type ReviewItem,
} from '@/components/products/ProductReviews'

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
  initialReviews?: ReviewItem[]
  initialAverageRating?: number
}

export default async function ProductDetails({
  product,
  locale,
  imagePriority = true,
  potter,
  relatedProducts,
  initialReviews,
  initialAverageRating,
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

  const hasSpecs = Boolean(dimensionsStr || weightStr || leadTimeStr)
  const hasMetadata = Boolean(
    product.category || (product.tags && product.tags.length > 0)
  )

  return (
    <>
      <div className="px-4 pt-6 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <nav
          aria-label={t('breadcrumb')}
          className="text-xs sm:text-sm text-stone-500 dark:text-stone-400"
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <IntentLink
                href={`/${locale}`}
                className="hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
              >
                {t('home')}
              </IntentLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <IntentLink
                href={`/${locale}/products`}
                className="hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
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
                    className="hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
                  >
                    {productCategoryLabel(tCategory, product.category)}
                  </IntentLink>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li
              aria-current="page"
              className="text-stone-900 dark:text-stone-100 font-medium truncate"
            >
              {title}
            </li>
          </ol>
        </nav>
      </div>

      <div className="px-4 pt-5 pb-10 sm:px-6 sm:pt-6 sm:pb-12 lg:px-8 lg:pt-8 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left column: gallery */}
        <div className="lg:col-span-7">
          <Gallery
            images={images}
            title={title}
            imagePriority={imagePriority}
          />
        </div>

        {/* Right column: sticky purchase & details panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          {potter && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <IntentLink
                href={`/${locale}/potters/${potter.id}`}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
              >
                {t('byPotter', { name: potter.name[locale] })}
              </IntentLink>
              {isNonEmptyText(styleText) ? (
                <IntentLink
                  href={`/${locale}/products?style=${encodeURIComponent(styleText.trim())}`}
                  className="inline-block rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-0.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:border-[#9A4D2A] dark:hover:border-[#e39169] hover:text-[#9A4D2A] dark:hover:text-[#e39169] transition-colors"
                >
                  {styleText.trim()}
                </IntentLink>
              ) : null}
            </div>
          )}

          <h1 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 leading-tight mb-2.5">
            {title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="text-2xl font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
              {formatYen(product.price)}
            </span>
            <ApproxPrice
              amountYen={product.price}
              locale={locale}
              className="text-sm text-stone-500 dark:text-stone-400 tabular-nums"
            />
            {soldOut ? (
              <span className="inline-block rounded-full bg-stone-900 dark:bg-stone-100 px-3 py-0.5 text-xs font-medium text-white dark:text-stone-900">
                {t('soldOut')}
              </span>
            ) : typeof product.stock === 'number' && product.stock > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:text-stone-300 tabular-nums">
                  {t('inStock', { count: product.stock })}
                </span>
                {product.stock === 1 && (
                  <span className="text-xs font-medium text-[#9A4D2A] dark:text-[#e39169]">
                    {t('oneOfAKind')}
                  </span>
                )}
              </div>
            ) : null}
          </div>

          <div className="mb-5 flex flex-wrap items-stretch gap-3">
            <AddToCartControls
              productId={product.id}
              title={title}
              price={product.price}
              image={images[0] ?? ''}
              stock={product.stock}
            />
            <FavoriteButton productId={product.id} />
          </div>

          {soldOut && potter ? (
            <FollowPotterCard
              potterId={potter.id}
              potterName={potter.name[locale]}
              compact
            />
          ) : null}

          {/* Buyer Assurance Box */}
          <div className="mb-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#201d1a] p-4 space-y-2.5 text-xs text-stone-700 dark:text-stone-300">
            <div className="flex items-start gap-2.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                className="w-4 h-4 mt-0.5 shrink-0 text-[#9A4D2A] dark:text-[#d47b52]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3.75c2.25 2.7 3.75 5.1 3.75 7.5a3.75 3.75 0 11-7.5 0c0-2.4 1.5-4.8 3.75-7.5zM6.75 18.75h10.5"
                />
              </svg>
              <span>{t('handmadeInMashiko')}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                className="w-4 h-4 mt-0.5 shrink-0 text-[#9A4D2A] dark:text-[#d47b52]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3l7.5 3v5.25c0 4.65-3.15 8.85-7.5 9.75-4.35-.9-7.5-5.1-7.5-9.75V6L12 3zm-2.25 9.75l1.5 1.5 3.75-3.75"
                />
              </svg>
              <div>
                <p>{t('shippingReturns')}</p>
                <IntentLink
                  href={`/${locale}/shipping`}
                  className="inline-block mt-1 font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
                >
                  {t('shippingPolicyLink')} →
                </IntentLink>
              </div>
            </div>
          </div>

          <p className="mb-6 text-stone-700 dark:text-stone-300 text-sm sm:text-base text-left leading-relaxed">
            {product.description[locale]}
          </p>
          {(hasSpecs || hasMetadata) && (
            <div className="border-t border-stone-200 dark:border-stone-800 pt-5 mb-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2">
                {t('specsAndDetails')}
              </p>

              {hasSpecs && (
                <section aria-labelledby="specs-heading">
                  <h2 id="specs-heading" className="sr-only">
                    {t('specs')}
                  </h2>
                  <dl className="divide-y divide-stone-200 dark:divide-stone-800 text-sm text-stone-700 dark:text-stone-300">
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
                        <dd className="font-medium text-right">
                          {leadTimeStr}
                        </dd>
                      </div>
                    )}
                  </dl>
                  <ScaleReference
                    widthCm={product.widthCm ?? product.lengthCm}
                    heightCm={product.heightCm}
                    locale={locale}
                  />
                </section>
              )}

              {hasMetadata && (
                <section aria-labelledby="metadata-heading">
                  <h2 id="metadata-heading" className="sr-only">
                    {t('metadata')}
                  </h2>
                  <dl
                    className={`divide-y divide-stone-200 dark:divide-stone-800 ${hasSpecs ? 'border-t border-stone-200 dark:border-stone-800' : ''} text-sm text-stone-700 dark:text-stone-300`}
                  >
                    {product.category && (
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-500 dark:text-stone-400">
                          {t('category')}
                        </dt>
                        <dd className="font-medium text-right">
                          <IntentLink
                            href={`/${locale}/products?category=${encodeURIComponent(product.category)}`}
                            className="text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
                          >
                            {productCategoryLabel(tCategory, product.category)}
                          </IntentLink>
                        </dd>
                      </div>
                    )}
                    {product.tags && product.tags.length > 0 && (
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <dt className="text-stone-500 dark:text-stone-400 pt-0.5">
                          {t('tags')}
                        </dt>
                        <dd className="flex flex-wrap justify-end gap-1.5">
                          {product.tags.map((tag) => (
                            <IntentLink
                              key={tag}
                              href={`/${locale}/products?q=${encodeURIComponent(tag)}`}
                              className="inline-block rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-0.5 text-xs text-stone-700 dark:text-stone-300 hover:border-[#9A4D2A] dark:hover:border-[#d47b52] transition-colors"
                            >
                              {tag}
                            </IntentLink>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                </section>
              )}
            </div>
          )}

          {/* Care & Handling Accordion */}
          <CareAccordion
            title={t('careTitle')}
            items={[t('careHandWash'), t('careThermal'), t('careGlaze')]}
          />
        </div>
      </div>

      {(potter || (relatedProducts && relatedProducts.length > 0)) && (
        <div className="px-4 pb-12 sm:px-6 lg:px-8 max-w-6xl mx-auto">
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
                className="group flex items-start gap-4 sm:gap-5"
              >
                {potter.imageUrl && (
                  <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-lg bg-stone-200 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                    <SmartImage
                      src={potter.imageUrl}
                      alt={potter.name[locale] || 'Potter'}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-serif text-lg sm:text-xl font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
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
            <section aria-labelledby="related-heading" className="pt-10">
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <h2
                  id="related-heading"
                  className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100"
                >
                  {t('moreFromThisPotter', {
                    default: 'More from this potter',
                  })}
                </h2>
                {potter && (
                  <IntentLink
                    href={`/${locale}/potters/${potter.id}`}
                    className="text-xs sm:text-sm font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline shrink-0"
                  >
                    {t('viewStudio')}
                  </IntentLink>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {relatedProducts.slice(0, 8).map((rp) => {
                  const rpTitle = rp.title[locale]
                  const rpImg = rp.mainImage || (rp.photos?.[0] ?? '')
                  return (
                    <IntentLink
                      key={rp.id}
                      href={`/${locale}/products/${rp.id}`}
                      aria-label={rpTitle || 'Product'}
                      className="group block"
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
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
                      <div className="mt-2 text-sm font-medium text-stone-900 dark:text-stone-100 line-clamp-1 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
                        {rpTitle}
                      </div>
                      <div className="text-sm text-stone-600 dark:text-stone-400 tabular-nums">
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
      <ProductReviews
        productId={product.id}
        initialReviews={initialReviews}
        initialAverageRating={initialAverageRating}
      />
    </>
  )
}
