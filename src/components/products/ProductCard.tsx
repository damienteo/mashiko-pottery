'use client'

import { useTranslations } from 'next-intl'
import SmartImage from '@/components/ui/SmartImage'
import IntentLink from '@/components/ui/IntentLink'

import type { Product } from '@/types/product'
import type { Locale } from '@/types/i18n'
import { formatYen } from '@/utils/format'
import { logSelectItem } from '@/lib/analytics'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import ApproxPrice from '@/components/currency/ApproxPrice'

export type ProductCardVariant = 'default' | 'compact'

export interface ProductCardProps {
  product: Product
  locale: Locale
  href?: string
  variant?: ProductCardVariant
  priority?: boolean
  fetchPriority?: 'high' | 'low' | 'auto'
}

export default function ProductCard({
  product,
  locale,
  href,
  variant = 'default',
  priority = false,
  fetchPriority,
}: ProductCardProps) {
  const t = useTranslations('product')

  const title = product.title?.[locale] ?? ''
  const description = product.description?.[locale] ?? ''
  const compact = variant === 'compact'
  const soldOut = product.stock === 0

  const rawImageSrc = product.mainImage || product.photos?.[0] || ''
  const imageSrc = rawImageSrc ? toR2ThumbUrl(rawImageSrc) : ''
  const productHref = href ?? `/${locale}/products/${product.id}`

  return (
    <article className="group flex flex-col h-full">
      <IntentLink
        href={productHref}
        className="flex flex-col h-full"
        aria-label={title || 'Product'}
        onClick={() =>
          logSelectItem('catalog', {
            id: product.id,
            title,
            price: product.price,
            category: product.category,
          })
        }
      >
        <div className="relative w-full aspect-square overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200/80 dark:border-stone-800">
          {imageSrc ? (
            <SmartImage
              src={imageSrc}
              alt={title || 'Product image'}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.05]"
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              priority={priority}
              fetchPriority={fetchPriority}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 dark:from-stone-800 dark:to-stone-900 text-stone-400 dark:text-stone-500"
              aria-hidden="true"
            >
              <svg
                className="h-10 w-10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </div>
          )}
          {soldOut ? (
            <span className="absolute top-2.5 left-2.5 rounded bg-stone-900/85 dark:bg-stone-950/90 px-2.5 py-0.5 text-xs font-medium text-white">
              {t('soldOut')}
            </span>
          ) : null}
        </div>
        <div className="mt-2.5 sm:mt-3 flex-1 flex flex-col items-start text-left">
          <h3 className="text-base sm:text-lg leading-snug font-serif text-stone-900 dark:text-stone-100 line-clamp-2 min-h-[2.75rem] group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
            {title}
          </h3>
          <div className="mt-auto pt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 font-medium tabular-nums">
              {formatYen(product.price)}
            </p>
            <ApproxPrice amountYen={product.price} locale={locale} />
            {product.stock === 1 ? (
              <span className="text-xs font-medium text-[#9A4D2A] dark:text-[#e39169]">
                {t('oneOfAKind')}
              </span>
            ) : null}
          </div>
          {!compact && !!description && (
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </IntentLink>
    </article>
  )
}
