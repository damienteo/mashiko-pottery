'use client'

import { useRef, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import ProductsToolbar from '@/components/products/ProductsToolbar'
import ProductGrid from '@/components/products/ProductGrid'
import PaginationBar from '@/components/ui/PaginationBar'
import IntentLink from '@/components/ui/IntentLink'
import { PendingSurface } from '@/components/navigation/pendingUi'
import { fetchProductListFromApi } from '@/lib/catalog/fetchProductList'
import { emptyProductFilters } from '@/lib/catalog/productListQuery'
import type { ProductListResult } from '@/lib/catalog/products'
import type { ProductFilters } from '@/types/common'
import type { Locale } from '@/types/i18n'
import { PRODUCT_CATEGORIES } from '@/constants/productCategories'

export default function PotterProductsCatalog({
  potterId,
  potterName,
  locale,
  initialData,
  serverGrid,
}: {
  potterId: number
  potterName?: string
  locale: Locale
  initialData: ProductListResult
  serverGrid: React.ReactNode
}) {
  const tProduct = useTranslations('product')
  const tPotter = useTranslations('potter')
  const tCommon = useTranslations('common')
  const tProducts = useTranslations('products')
  const sectionRef = useRef<HTMLElement>(null)
  const [isPending, startTransition] = useTransition()
  const [data, setData] = useState<ProductListResult>(initialData)
  const [filtersLocal, setFiltersLocal] = useState<ProductFilters>({
    ...emptyProductFilters(),
    locale,
  })
  const [error, setError] = useState<string | null>(null)
  const [usingServerGrid, setUsingServerGrid] = useState(true)

  const pagination = data.pagination
  const name = potterName?.trim() ?? ''
  const worksHeading = name ? tProduct('worksBy', { name }) : tProduct('works')

  const load = async (
    page: number,
    limit: number,
    nextFilters: ProductFilters
  ) => {
    const result = await fetchProductListFromApi({
      page,
      limit,
      filters: { ...nextFilters, potterId, locale },
    })
    setUsingServerGrid(false)
    setData(result)
  }

  const runLoad = (
    page: number,
    limit: number,
    nextFilters: ProductFilters
  ) => {
    startTransition(async () => {
      setError(null)
      try {
        await load(page, limit, nextFilters)
      } catch {
        setError(tProducts('fetchError'))
      }
    })
  }

  return (
    <section ref={sectionRef} className="mt-10 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-6">
        <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100">
          {worksHeading}
        </h2>
        <IntentLink
          href={`/${locale}/potters`}
          className="text-sm font-medium text-[#9A4D2A] dark:text-[#d47b52] hover:underline shrink-0"
        >
          {tPotter('allPottersLink')}
        </IntentLink>
      </div>

      <ProductsToolbar
        value={filtersLocal}
        onSearch={(next) => {
          setFiltersLocal(next)
          runLoad(1, pagination.limit || 12, next)
        }}
        categories={[...PRODUCT_CATEGORIES]}
        showPotterId={false}
        showStyle={false}
        showActive={false}
        showTopPagination={false}
        page={pagination.page || 1}
        totalPages={pagination.totalPages || 0}
        limit={pagination.limit || 12}
        onChangeLimit={(size) => {
          runLoad(1, size, filtersLocal)
        }}
        onChangePage={(pageNum) => {
          runLoad(pageNum, pagination.limit || 12, filtersLocal)
        }}
      />

      {error ? (
        <div className="mt-6 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 p-8 text-red-700 dark:text-red-300">
          <p>{error}</p>
          <button
            type="button"
            className="mt-3 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-1.5 text-sm font-medium"
            onClick={() => runLoad(1, pagination.limit || 12, filtersLocal)}
          >
            {tProduct('list.retry')}
          </button>
        </div>
      ) : (
        <PendingSurface
          isPending={isPending}
          loadingLabel={tCommon('loading')}
          className="mt-6"
        >
          {data.products.length === 0 ? (
            <p className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#201d1a] p-10 text-center text-stone-600 dark:text-stone-400">
              {tProduct('list.empty')}
            </p>
          ) : usingServerGrid ? (
            serverGrid
          ) : (
            <ProductGrid
              products={data.products}
              locale={locale}
              variant="compact"
            />
          )}
          {data.products.length > 0 && (
            <PaginationBar
              page={pagination.page || 1}
              totalPages={pagination.totalPages || 0}
              total={pagination.total}
              limit={pagination.limit || 12}
              onChangePage={(pageNum) => {
                runLoad(pageNum, pagination.limit || 12, filtersLocal)
                sectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }}
              prevLabel={tProducts('toolbar.pagination.prev')}
              nextLabel={tProducts('toolbar.pagination.next')}
              showingLabel={
                typeof pagination.total === 'number' && pagination.total > 0
                  ? tProducts('toolbar.pagination.showing', {
                      start:
                        ((pagination.page || 1) - 1) *
                          (pagination.limit || 12) +
                        1,
                      end: Math.min(
                        (pagination.page || 1) * (pagination.limit || 12),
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
    </section>
  )
}
