'use client'

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import type { PotterFilters } from '@/types/common'

export type PottersToolbarProps = {
  value: PotterFilters
  onSearch: (next: PotterFilters) => void
  showTopPagination?: boolean
  page?: number
  totalPages?: number
  limit?: number
  onChangePage?: (page: number) => void
  onChangeLimit?: (limit: number) => void
}

type FormValues = {
  name: string
  style: string
  active: '' | 'true' | 'false'
}

export default function PottersToolbar({
  value,
  onSearch,
  showTopPagination = true,
  page = 1,
  totalPages = 0,
  limit = 9,
  onChangePage = () => {},
  onChangeLimit = () => {},
}: PottersToolbarProps) {
  const t = useTranslations('potters.toolbar')
  const tPagination = useTranslations('products.toolbar.pagination')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const activeFilterCount = [
    value.name,
    value.style,
    value.active !== null && value.active !== undefined ? 'active' : null,
  ].filter((v) => v !== null && v !== undefined && v !== '').length

  const defaultValues = useMemo<FormValues>(
    () => ({
      name: value.name ?? '',
      style: value.style ?? '',
      active:
        typeof value.active === 'boolean'
          ? value.active
            ? 'true'
            : 'false'
          : '',
    }),
    [value.name, value.style, value.active]
  )

  const { register, handleSubmit, reset } = useForm<FormValues>({
    defaultValues,
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  const onSubmit = handleSubmit((data) => {
    onSearch({
      name: data.name.trim() === '' ? null : data.name.trim(),
      style: data.style.trim() === '' ? null : data.style.trim(),
      active: data.active === '' ? null : data.active === 'true',
    })
  })

  const onClear = () => {
    reset({ name: '', style: '', active: '' })
    onSearch({ name: null, style: null, active: null })
  }

  return (
    <section className="px-4 py-4 sm:py-5 sm:px-6 lg:px-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-white/85 dark:bg-[#201d1a]/90 backdrop-blur">
      {/* Mobile collapsible filter trigger */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
          aria-label="Toggle filters"
          className="inline-flex items-center gap-2 min-h-10 px-3.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
        >
          <svg
            className="h-4 w-4 text-stone-600 dark:text-stone-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>{t('apply')}</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#9A4D2A] dark:bg-[#d47b52] text-white text-xs font-semibold tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          <label
            htmlFor="potter-page-size-mobile"
            className="text-xs font-medium text-stone-600 dark:text-stone-400"
          >
            {tPagination('pageSize')}
          </label>
          <select
            id="potter-page-size-mobile"
            value={limit}
            onChange={(e) => onChangeLimit(Number(e.target.value))}
            className="rounded-md border border-stone-300 dark:border-stone-700 px-2.5 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
          >
            {[9, 12, 24, 36].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={(e) => void onSubmit(e)}
        className={`space-y-4 ${filtersOpen ? 'block mt-4 md:mt-0' : 'hidden md:block'}`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label
              htmlFor="potter-search"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
            >
              {t('name.label')}
            </label>
            <input
              id="potter-search"
              type="text"
              placeholder={t('name.placeholder')}
              {...register('name')}
              className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            />
          </div>

          <div>
            <label
              htmlFor="potter-style"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
            >
              {t('style.label')}
            </label>
            <input
              id="potter-style"
              type="text"
              placeholder={t('style.placeholder')}
              {...register('style')}
              className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            />
          </div>

          <div>
            <label
              htmlFor="potter-active"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
            >
              {t('status.label')}
            </label>
            <select
              id="potter-active"
              {...register('active')}
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 py-2 text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            >
              <option value="">{t('status.all')}</option>
              <option value="true">{t('status.active')}</option>
              <option value="false">{t('status.inactive')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 sm:flex-initial h-10 rounded-md border border-transparent bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors cursor-pointer"
            >
              {t('apply')}
            </button>
            <button
              type="button"
              onClick={onClear}
              className="flex-1 sm:flex-initial h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 px-4 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors cursor-pointer"
            >
              {t('clear')}
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800 hidden md:flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center space-x-2">
            <label
              htmlFor="potter-page-size"
              className="text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              {tPagination('pageSize')}
            </label>
            <select
              id="potter-page-size"
              value={limit}
              onChange={(e) => onChangeLimit(Number(e.target.value))}
              className="rounded-md border border-stone-300 dark:border-stone-700 px-3 py-1.5 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            >
              {[9, 12, 24, 36].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {showTopPagination ? (
            <div className="flex items-center justify-end text-sm text-stone-700 dark:text-stone-300">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChangePage(page - 1)}
                className="h-9 rounded-md border border-stone-300 dark:border-stone-700 px-3 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {tPagination('prev')}
              </button>
              <span className="mx-4 tabular-nums">
                {tPagination('pageOf', {
                  page,
                  totalPages: Math.max(totalPages, 1),
                })}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || totalPages === 0}
                onClick={() => onChangePage(page + 1)}
                className="h-9 rounded-md border border-stone-300 dark:border-stone-700 px-3 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {tPagination('next')}
              </button>
            </div>
          ) : (
            <span className="text-sm text-stone-500 dark:text-stone-400 tabular-nums">
              {tPagination('pageOf', {
                page,
                totalPages: Math.max(totalPages, 1),
              })}
            </span>
          )}
        </div>
      </form>
    </section>
  )
}
