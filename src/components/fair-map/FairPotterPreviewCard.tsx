'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import ProductCard from '@/components/products/ProductCard'
import { FAIR_ZONE_MAP } from '@/constants/fairZones'
import { productCategoryLabel } from '@/constants/productCategories'
import { localizedText } from '@/lib/catalog/serialize'
import { shortStyleLabel } from '@/lib/fairMap/filterStalls'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import type { FairStallItem } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'
import type { Product } from '@/types/product'

interface FairPotterPreviewCardProps {
  stall: FairStallItem
  locale: Locale
  initialCategory?: string
  onClose?: () => void
  compact?: boolean
}

const VISIBLE_STEP = 12
const FETCH_LIMIT = 100

/** Module-level cache keyed by potterId so revisiting a pin or switching form pills is instant */
const potterCatalogCache = new Map<number, Product[]>()

export function clearPotterProductsCache() {
  potterCatalogCache.clear()
}

/**
 * Places the potter's variety-first map preview pieces at the very top of their
 * "All" catalog view so there is zero disconnect between the map showcase and the side panel.
 */
function prioritizeVarietyThumbs(
  products: readonly Product[],
  thumbPhotos: readonly string[]
): Product[] {
  if (thumbPhotos.length === 0 || products.length <= 1) {
    return [...products]
  }
  const rankByImage = new Map<string, number>()
  thumbPhotos.forEach((url, idx) => {
    if (!rankByImage.has(url)) rankByImage.set(url, idx)
  })

  const prioritized: Product[] = []
  const usedRank = new Set<number>()
  const rest: Product[] = []

  for (const product of products) {
    const img = product.mainImage || product.photos?.[0]
    const rank = img ? rankByImage.get(img) : undefined
    if (rank !== undefined && !usedRank.has(rank)) {
      usedRank.add(rank)
      prioritized.push(product)
    } else {
      rest.push(product)
    }
  }

  prioritized.sort((a, b) => {
    const ra = rankByImage.get(a.mainImage || a.photos?.[0] || '') ?? 999
    const rb = rankByImage.get(b.mainImage || b.photos?.[0] || '') ?? 999
    return ra - rb
  })

  return [...prioritized, ...rest]
}

/**
 * Potter-led, product-focused preview card for the /fair-map side panel & mobile bottom sheet.
 * Leads with the potter's identity (avatar, studio name, zone, glaze) and renders
 * a full ProductCard grid with the map's variety-first pieces pinned to the top.
 */
export default function FairPotterPreviewCard({
  stall,
  locale,
  initialCategory = '',
  onClose,
  compact = false,
}: FairPotterPreviewCardProps) {
  const t = useTranslations('fairMap.card')
  const tCategory = useTranslations('products.categories')

  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const [visibleCount, setVisibleCount] = useState(VISIBLE_STEP)
  const [allProducts, setAllProducts] = useState<Product[]>(
    () => potterCatalogCache.get(stall.potterId) ?? []
  )
  const [loading, setLoading] = useState(
    () => !potterCatalogCache.has(stall.potterId)
  )
  const categoryBarRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setActiveCategory(initialCategory)
    setVisibleCount(VISIBLE_STEP)
  }, [initialCategory])

  // Keep the active pottery form pill visible inside the horizontal scroll strip
  useEffect(() => {
    const bar = categoryBarRef.current
    if (!bar || !activeCategory) return
    const activeBtn = bar.querySelector<HTMLButtonElement>(
      `[data-category="${CSS.escape(activeCategory)}"]`
    )
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        inline: 'center',
        block: 'nearest',
        behavior: 'smooth',
      })
    }
  }, [activeCategory])

  useEffect(() => {
    const cached = potterCatalogCache.get(stall.potterId)
    if (cached) {
      setAllProducts(cached)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)

    const params = new URLSearchParams({
      potterId: String(stall.potterId),
      page: '1',
      limit: String(FETCH_LIMIT),
    })

    fetch(`/api/products?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return
        const json = (await res.json()) as {
          items?: Product[]
          products?: Product[]
        }
        const items = json.items ?? json.products ?? []
        potterCatalogCache.set(stall.potterId, items)
        if (!controller.signal.aborted) {
          setAllProducts(items)
        }
      })
      .catch(() => {
        // Ignore abort / transient fetch errors in preview
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [stall.potterId])

  const orderedProducts = useMemo(() => {
    if (activeCategory) {
      return allProducts.filter((p) => p.category === activeCategory)
    }
    return prioritizeVarietyThumbs(allProducts, stall.potter.thumbPhotos)
  }, [allProducts, activeCategory, stall.potter.thumbPhotos])

  const displayedProducts = useMemo(
    () => orderedProducts.slice(0, visibleCount),
    [orderedProducts, visibleCount]
  )

  const total = loading ? stall.potter.totalProducts : orderedProducts.length
  const remaining = Math.max(0, total - displayedProducts.length)

  const zoneMeta = FAIR_ZONE_MAP[stall.zoneKey]
  const zoneLabel = stall.zoneName[locale] || zoneMeta.name[locale]
  const potterName = localizedText(stall.potter.name, locale)
  const rawStyle = stall.potter.style
    ? localizedText(stall.potter.style, locale)
    : ''
  const styleShort = shortStyleLabel(rawStyle)

  return (
    <article
      data-testid="stall-preview-card"
      className={`flex flex-col rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] overflow-hidden shadow-sm ${
        compact ? 'max-h-[82dvh]' : 'lg:h-[680px]'
      }`}
    >
      {/* 1. Potter-Led Identity Header (pinned) */}
      <div className="shrink-0 p-3.5 sm:p-4 border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/80 dark:bg-[#1a1714]">
        <div className="flex items-start gap-3.5">
          {/* Potter Portrait Thumbnail */}
          <IntentLink
            href={`/${locale}/potters/${stall.potterId}`}
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-stone-200 dark:ring-stone-700/80 bg-stone-200 dark:bg-stone-800 shadow-xs"
          >
            {stall.potter.imageUrl ? (
              <SmartImage
                src={toR2ThumbUrl(stall.potter.imageUrl)}
                alt={potterName}
                fill
                sizes="56px"
                className="object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-sm font-serif font-semibold text-stone-500">
                {potterName.slice(0, 1)}
              </span>
            )}
          </IntentLink>

          {/* Studio Name + Zone + Glaze & Availability */}
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-stone-500 dark:text-stone-400">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: zoneMeta.color }}
              />
              <span className="truncate">{zoneLabel}</span>
            </div>

            <h2 className="mt-0.5 text-lg sm:text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 leading-snug truncate">
              <IntentLink
                href={`/${locale}/potters/${stall.potterId}`}
                className="hover:underline underline-offset-4"
              >
                {potterName}
              </IntentLink>
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {styleShort ? (
                <IntentLink
                  href={`/${locale}/glazes`}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-300/80 dark:border-stone-700 bg-white dark:bg-stone-800/80 px-2 py-0.5 text-[11px] font-medium text-[#8a4120] dark:text-[#e69a74] hover:border-[#9A4D2A]/50 dark:hover:border-[#d47b52]/60 transition-colors"
                >
                  <span>{styleShort}</span>
                  <span aria-hidden="true" className="opacity-70">
                    →
                  </span>
                </IntentLink>
              ) : null}
              {stall.potter.inStockCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-stone-200/60 dark:bg-stone-800/70 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-stone-500 dark:bg-stone-400"
                  />
                  {t('inStockBadge', { count: stall.potter.inStockCount })}
                </span>
              ) : null}
            </div>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('closePreview')}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors cursor-pointer"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          ) : null}
        </div>

        {/* Category Filter Pills for this Potter's Products */}
        {stall.potter.categories.length > 1 ? (
          <div
            ref={categoryBarRef}
            className="mt-3 flex flex-nowrap overflow-x-auto items-center gap-1.5 pb-0.5 thumbnail-scroll"
            role="group"
            aria-label={t('formsHeading')}
          >
            <button
              type="button"
              onClick={() => {
                setActiveCategory('')
                setVisibleCount(VISIBLE_STEP)
              }}
              aria-pressed={activeCategory === ''}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                activeCategory === ''
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
              }`}
            >
              {t('allCategories')}
            </button>
            {stall.potter.categories.map((cat) => (
              <button
                key={cat}
                type="button"
                data-category={cat}
                onClick={() => {
                  setActiveCategory(cat)
                  setVisibleCount(VISIBLE_STEP)
                }}
                aria-pressed={activeCategory === cat}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'bg-stone-200/70 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
                }`}
              >
                {productCategoryLabel(tCategory, cat)}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* 2. Full Products Grid (scrollable middle pane so header & CTAs stay pinned) */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            {t('sampleWorks')}
          </p>
          <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 tabular-nums">
            {displayedProducts.length} / {total}
          </span>
        </div>

        {loading ? (
          <div
            className="grid grid-cols-2 gap-3"
            aria-label={t('loadingWorks')}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2 animate-pulse">
                <div className="aspect-square w-full rounded-lg bg-stone-200 dark:bg-stone-800" />
                <div className="h-3 w-3/4 rounded bg-stone-200 dark:bg-stone-800" />
                <div className="h-3 w-1/2 rounded bg-stone-200 dark:bg-stone-800" />
              </div>
            ))}
          </div>
        ) : displayedProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                locale={locale}
                variant="compact"
              />
            ))}
          </div>
        ) : null}

        {!loading && remaining > 0 ? (
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + VISIBLE_STEP)}
            className="mt-4 w-full min-h-9 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            {t('loadMore', { remaining })}
          </button>
        ) : null}
      </div>

      {/* 3. Potter-Level CTAs (pinned at bottom) */}
      <div className="shrink-0 p-3 sm:p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/90 dark:bg-[#1a1714] grid grid-cols-2 gap-2.5">
        <IntentLink
          href={`/${locale}/potters/${stall.potterId}`}
          className="inline-flex items-center justify-center min-h-10 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors text-center"
        >
          {t('viewProfile')}
        </IntentLink>
        <IntentLink
          href={`/${locale}/potters/${stall.potterId}#works`}
          className="inline-flex items-center justify-center min-h-10 rounded-lg bg-[#9A4D2A] dark:bg-[#d47b52] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white dark:text-stone-950 hover:bg-[#823f21] dark:hover:bg-[#e08b63] transition-colors text-center"
        >
          {t('shopYearRound')}
        </IntentLink>
      </div>
    </article>
  )
}
