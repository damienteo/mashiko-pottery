'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import PottersToolbar from '@/components/potters/PottersToolbar'
import PotterGrid from '@/components/potters/PotterGrid'
import PaginationBar from '@/components/ui/PaginationBar'
import { PendingSurface } from '@/components/navigation/pendingUi'
import { fetchPotterListFromApi } from '@/lib/catalog/fetchPotterList'
import {
  emptyPotterFilters,
  parsePotterListSearchParams,
  toPotterListQueryString,
} from '@/lib/catalog/potterListQuery'
import type { PotterListResult } from '@/lib/catalog/potters'
import type { PotterFilters } from '@/types/common'
import type { Locale } from '@/types/i18n'

export default function PottersCatalog({
  initialData,
  locale,
  serverGrid,
}: {
  initialData: PotterListResult
  locale: Locale
  serverGrid: React.ReactNode
}) {
  const t = useTranslations()
  const fetchError = t('potters.fetchError')
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [data, setData] = useState<PotterListResult>(initialData)
  const [error, setError] = useState<string | null>(null)
  const filtersRef = useRef<HTMLDivElement>(null)

  const load = useCallback(
    async (page: number, limit: number, filters: Partial<PotterFilters>) => {
      const next = await fetchPotterListFromApi({ page, limit, filters })
      setData(next)
    },
    []
  )

  const syncFromLocation = useCallback(() => {
    const parsed = parsePotterListSearchParams(
      new URLSearchParams(window.location.search),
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
        await load(parsed.page, parsed.limit, parsed.filters)
      } catch {
        setError(fetchError)
      }
    })
  }, [initialData, load, fetchError])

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
    filters: Partial<PotterFilters>
  ) => {
    const qs = toPotterListQueryString({ page, limit, filters })
    startTransition(async () => {
      setError(null)
      try {
        router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
        await load(page, limit, filters)
      } catch {
        setError(fetchError)
      }
    })
  }

  const filters: PotterFilters = {
    ...emptyPotterFilters(),
    ...data.filters,
  }
  const pagination = data.pagination
  const showServerGrid = data === initialData

  return (
    <>
      <div ref={filtersRef} className="scroll-mt-24">
        <PottersToolbar
          value={filters}
          onSearch={(next) => {
            pushQuery(1, pagination.limit, next)
          }}
          page={pagination.page}
          totalPages={pagination.totalPages}
          limit={pagination.limit}
          showTopPagination={false}
          onChangeLimit={(size) => {
            pushQuery(1, size, filters)
          }}
          onChangePage={(pageNum) => {
            pushQuery(pageNum, pagination.limit, filters)
          }}
        />
      </div>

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
            {data.potters.length === 0 ? (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1b1815] p-12 text-center">
                <p className="text-stone-600 dark:text-stone-400">
                  {t('potters.empty')}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    pushQuery(1, pagination.limit, emptyPotterFilters())
                  }
                  className="mt-4 rounded-md border border-stone-300 dark:border-stone-700 px-4 py-2 text-sm font-medium text-stone-800 dark:text-stone-200 hover:border-stone-900 dark:hover:border-stone-400 transition-colors cursor-pointer"
                >
                  {t('potters.toolbar.clear')}
                </button>
              </div>
            ) : showServerGrid ? (
              serverGrid
            ) : (
              <PotterGrid potters={data.potters} locale={locale} />
            )}
            {data.potters.length > 0 && (
              <PaginationBar
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onChangePage={(pageNum) => {
                  pushQuery(pageNum, pagination.limit, filters)
                  filtersRef.current?.scrollIntoView?.({
                    behavior: 'smooth',
                    block: 'start',
                  })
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
    </>
  )
}
