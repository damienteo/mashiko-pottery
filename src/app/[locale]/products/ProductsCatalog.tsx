'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { logSearch, logViewItemList } from '@/lib/analytics'
import ProductsToolbar, {
  type PotterFilterOption,
} from '@/components/products/ProductsToolbar'
import ProductGrid from '@/components/products/ProductGrid'
import PaginationBar from '@/components/ui/PaginationBar'
import IntentLink from '@/components/ui/IntentLink'
import { PendingSurface } from '@/components/navigation/pendingUi'
import { fetchProductListFromApi } from '@/lib/catalog/fetchProductList'
import {
  emptyProductFilters,
  parseProductListSearchParams,
  toProductListQueryString,
} from '@/lib/catalog/productListQuery'
import type { ProductListResult } from '@/lib/catalog/products'
import type { ProductFilters } from '@/types/common'
import type { Locale } from '@/types/i18n'
import { PRODUCT_CATEGORIES } from '@/constants/productCategories'

export default function ProductsCatalog({
  initialData,
  locale,
  serverGrid,
  potters = [],
}: {
  initialData: ProductListResult
  locale: Locale
  serverGrid: React.ReactNode
  potters?: PotterFilterOption[]
}) {
  const t = useTranslations()
  const fetchError = t('products.fetchError')
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [data, setData] = useState<ProductListResult>(initialData)
  const [error, setError] = useState<string | null>(null)
  const lastTrackedListKey = useRef<string>('')

  useEffect(() => {
    if (data.products.length === 0) return
    const listKey = `${data.pagination.page}:${data.products.map((p) => p.id).join(',')}`
    if (lastTrackedListKey.current === listKey) return
    lastTrackedListKey.current = listKey
    logViewItemList(
      'products_catalog',
      data.products.map((p) => ({
        id: p.id,
        title: p.title[locale],
        price: p.price,
        category: p.category,
      }))
    )
  }, [data.products, data.pagination.page, locale])

  const load = useCallback(
    async (page: number, limit: number, filters: Partial<ProductFilters>) => {
      const next = await fetchProductListFromApi({ page, limit, filters })
      setData(next)
    },
    []
  )

  const syncFromLocation = useCallback(() => {
    const parsed = parseProductListSearchParams(
      new URLSearchParams(window.location.search),
      locale,
      {
        page: initialData.pagination.page,
        limit: initialData.pagination.limit,
      }
    )
    if (!parsed.hasQuery) {
      startTransition(() => {
        setData(initialData)
        setError(null)
      })
      return
    }
    startTransition(async () => {
      setError(null)
      try {
        await load(parsed.page, parsed.limit, { ...parsed.filters, locale })
      } catch {
        setError(fetchError)
      }
    })
  }, [initialData, locale, load, fetchError])

  // SSR the catalog markup; sync query after paint and on Back/Forward (popstate).
  useEffect(() => {
    syncFromLocation()
    const onPopState = () => {
      syncFromLocation()
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [syncFromLocation])

  const pushQuery = (
    page: number,
    limit: number,
    filters: Partial<ProductFilters>
  ) => {
    const qs = toProductListQueryString({
      page,
      limit,
      filters: { ...filters, locale },
    })
    startTransition(async () => {
      setError(null)
      try {
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
        await load(page, limit, { ...filters, locale })
      } catch {
        setError(fetchError)
      }
    })
  }

  const filters: ProductFilters = {
    ...emptyProductFilters(),
    ...data.filters,
    locale,
  }
  const pagination = data.pagination
  const showServerGrid = data === initialData

  return (
    <section className="py-10 sm:py-12 bg-[#faf7f2] dark:bg-[#161412]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label={t('product.breadcrumb')}
          className="mb-5 text-xs sm:text-sm text-stone-500 dark:text-stone-400 flex items-center gap-1.5"
        >
          <IntentLink
            href={`/${locale}`}
            className="hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
          >
            {t('product.home')}
          </IntentLink>
          <span aria-hidden="true">/</span>
          <span className="text-stone-900 dark:text-stone-100 font-medium">
            {t('products.title')}
          </span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-2">
              {t('products.eyebrow')}
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 leading-tight">
              {t('products.title')}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-400">
              {t('products.subtitle')}
            </p>
          </div>
          {typeof pagination.total === 'number' && (
            <span className="inline-flex items-center self-start sm:self-auto rounded-full bg-white dark:bg-[#1b1815] border border-stone-200 dark:border-stone-800 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-300 tabular-nums shrink-0">
              {t('products.totalPieces', { count: pagination.total })}
            </span>
          )}
        </div>

        <ProductsToolbar
          value={filters}
          onSearch={(next) => {
            if (next.q && next.q !== filters.q) {
              logSearch(next.q)
            }
            pushQuery(1, pagination.limit, next)
          }}
          categories={[...PRODUCT_CATEGORIES]}
          potters={potters}
          showPotterId={false}
          showStyle={false}
          showActive={false}
          page={pagination.page}
          totalPages={pagination.totalPages}
          limit={pagination.limit}
          onChangeLimit={(size) => {
            pushQuery(1, size, filters)
          }}
          onChangePage={(pageNum) => {
            pushQuery(pageNum, pagination.limit, filters)
          }}
        />

        <div className="mt-8">
          {error ? (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 p-8 text-center text-red-700 dark:text-red-300">
              <p>{error}</p>
              <button
                type="button"
                className="mt-4 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-2 text-sm font-medium"
                onClick={() =>
                  pushQuery(pagination.page || 1, pagination.limit, filters)
                }
              >
                {t('product.list.retry')}
              </button>
            </div>
          ) : (
            <PendingSurface
              isPending={isPending}
              loadingLabel={t('common.loading')}
            >
              {data.products.length === 0 ? (
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] p-12 text-center">
                  <p className="text-stone-600 dark:text-stone-400">
                    {t('products.empty')}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      pushQuery(1, pagination.limit, emptyProductFilters())
                    }
                    className="mt-4 rounded-md border border-stone-300 dark:border-stone-700 px-4 py-2 text-sm font-medium text-stone-800 dark:text-stone-200 hover:border-stone-900 dark:hover:border-stone-400 transition-colors"
                  >
                    {t('products.toolbar.clear')}
                  </button>
                </div>
              ) : showServerGrid ? (
                serverGrid
              ) : (
                <ProductGrid
                  products={data.products}
                  locale={locale}
                  variant="compact"
                  prioritizeFirstRow
                />
              )}
              {data.products.length > 0 && (
                <PaginationBar
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onChangePage={(pageNum) => {
                    pushQuery(pageNum, pagination.limit, filters)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  prevLabel={t('products.toolbar.pagination.prev')}
                  nextLabel={t('products.toolbar.pagination.next')}
                  showingLabel={
                    typeof pagination.total === 'number' && pagination.total > 0
                      ? t('products.toolbar.pagination.showing', {
                          start: (pagination.page - 1) * pagination.limit + 1,
                          end: Math.min(
                            pagination.page * pagination.limit,
                            pagination.total
                          ),
                          total: pagination.total,
                        })
                      : undefined
                  }
                />
              )}
            </PendingSurface>
          )}
        </div>
      </div>
    </section>
  )
}
