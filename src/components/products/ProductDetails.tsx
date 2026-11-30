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

  return (
    <>
      <div className="px-4 pt-6 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <nav aria-label={t('breadcrumb')} className="text-sm text-gray-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <IntentLink href={`/${locale}`} className="hover:text-gray-800">
                {t('home')}
              </IntentLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <IntentLink
                href={`/${locale}/products`}
                className="hover:text-gray-800"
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
                    className="hover:text-gray-800"
                  >
                    {productCategoryLabel(tCategory, product.category)}
                  </IntentLink>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li
              aria-current="page"
              className="text-gray-900 font-medium truncate"
            >
              {title}
            </li>
          </ol>
        </nav>
      </div>

      <div className="px-4 pt-4 pb-3 sm:px-6 sm:pt-6 sm:pb-4 lg:px-8 lg:pt-8 lg:pb-5 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left column: images and thumbnails */}
        <div>
          <Gallery
            images={images}
            title={title}
            imagePriority={imagePriority}
          />
        </div>

        {/* Right column: product details */}
        <div>
          <h1 className="text-2xl font-bold mb-2">{title}</h1>
          <div className="text-xl font-semibold mb-3">
            {formatYen(product.price)}
          </div>
          {soldOut ? (
            <p className="mb-4 inline-block rounded bg-gray-900/80 px-2 py-0.5 text-sm font-medium text-white">
              {t('soldOut')}
            </p>
          ) : typeof product.stock === 'number' && product.stock > 0 ? (
            <p className="mb-4 text-sm text-gray-600">
              {t('inStock', { count: product.stock })}
            </p>
          ) : null}
          <AddToCartControls
            productId={product.id}
            title={title}
            price={product.price}
            image={images[0] ?? ''}
            stock={product.stock}
          />
          <p className="mb-4 text-xs text-gray-600 rounded border border-gray-200 bg-gray-50 px-3 py-2">
            {t('insuredPackagingNote')}
          </p>
          <p className="mb-4 text-gray-700 text-left leading-relaxed">
            {product.description[locale]}
          </p>
          {(dimensionsStr || weightStr) && (
            <section aria-labelledby="specs-heading" className="mb-4">
              <h2 id="specs-heading" className="sr-only">
                {t('specs')}
              </h2>
              <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-2 text-gray-700">
                {dimensionsStr && (
                  <>
                    <dt className="text-gray-500">{t('dimensions')}</dt>
                    <dd>{dimensionsStr}</dd>
                  </>
                )}
                {weightStr && (
                  <>
                    <dt className="text-gray-500">{t('weight')}</dt>
                    <dd>{weightStr}</dd>
                  </>
                )}
              </dl>
            </section>
          )}
          {(product.category || (product.tags && product.tags.length > 0)) && (
            <section aria-labelledby="metadata-heading" className="mb-4">
              <h2 id="metadata-heading" className="sr-only">
                {t('metadata')}
              </h2>
              <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-2 text-gray-700">
                {product.category && (
                  <>
                    <dt className="text-gray-500">{t('category')}</dt>
                    <dd>{productCategoryLabel(tCategory, product.category)}</dd>
                  </>
                )}
                {product.tags && product.tags.length > 0 && (
                  <>
                    <dt className="text-gray-500">{t('tags')}</dt>
                    <dd>{product.tags.join(', ')}</dd>
                  </>
                )}
              </dl>
            </section>
          )}
        </div>
      </div>

      {(potter || (relatedProducts && relatedProducts.length > 0)) && (
        <div className="px-4 pb-4 sm:px-6 sm:pb-5 lg:px-8 lg:pb-6 max-w-5xl mx-auto">
          {potter && (
            <section aria-labelledby="potter-heading">
              <h2 id="potter-heading" className="text-lg font-semibold mb-3">
                {t('aboutPotter', { default: 'About the potter' })}
              </h2>
              <IntentLink
                href={`/${locale}/potters/${potter.id}`}
                className="flex items-start gap-4"
              >
                {potter.imageUrl && (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded">
                    <SmartImage
                      src={potter.imageUrl}
                      alt={potter.name[locale] || 'Potter'}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-medium">{potter.name[locale]}</div>
                  {isNonEmptyText(styleText) ? (
                    <div className="text-sm text-gray-600">
                      {styleText.trim()}
                    </div>
                  ) : null}
                  {potter.bio?.[locale] && (
                    <p className="mt-2 text-sm text-gray-700 line-clamp-3 text-left leading-relaxed">
                      {potter.bio[locale]}
                    </p>
                  )}
                </div>
              </IntentLink>
            </section>
          )}

          {relatedProducts && relatedProducts.length > 0 && (
            <section aria-labelledby="related-heading" className="pt-8">
              <h2 id="related-heading" className="text-lg font-semibold mb-3">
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
                      <div className="relative aspect-square w-full overflow-hidden rounded">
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
                      <div className="mt-2 text-sm font-medium line-clamp-1">
                        {rpTitle}
                      </div>
                      <div className="text-sm text-gray-600">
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
