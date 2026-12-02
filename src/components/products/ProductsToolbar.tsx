'use client'

import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { ProductFilters, ProductSortOption } from '@/types/common'
import { useTranslations } from 'next-intl'
import {
  PRODUCT_CATEGORIES,
  productCategoryLabel,
} from '@/constants/productCategories'

export interface PotterFilterOption {
  id: number
  name: string
}

export type ProductsToolbarProps = {
  value: ProductFilters
  onSearch: (next: ProductFilters) => void
  categories?: string[]
  styles?: string[]
  potters?: PotterFilterOption[]
  showPotterId?: boolean
  showStyle?: boolean
  showActive?: boolean
  showTopPagination?: boolean
  page?: number
  totalPages?: number
  limit?: number
  onChangePage?: (page: number) => void
  onChangeLimit?: (limit: number) => void
}

type FormValues = {
  q: string
  category: string
  style: string
  active: '' | 'true' | 'false'
  priceMin: number | null
  priceMax: number | null
  potterId?: number | null
  sort: ProductSortOption | ''
}

export default function ProductsToolbar({
  value,
  onSearch,
  categories = [...PRODUCT_CATEGORIES],
  styles = [],
  potters = [],
  showPotterId = false,
  showStyle = true,
  showActive = true,
  showTopPagination = true,
  page = 1,
  totalPages = 0,
  limit = 12,
  onChangePage = () => {},
  onChangeLimit = () => {},
}: ProductsToolbarProps) {
  const t = useTranslations('products.toolbar')
  const tCategory = useTranslations('products.categories')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const defaultValues = useMemo<FormValues>(
    () => ({
      q: value.q ?? '',
      category: value.category ?? '',
      style: value.style ?? '',
      active:
        typeof value.active === 'boolean'
          ? value.active
            ? 'true'
            : 'false'
          : '',
      priceMin:
        typeof value.priceMin === 'number' && !Number.isNaN(value.priceMin)
          ? value.priceMin
          : null,
      priceMax:
        typeof value.priceMax === 'number' && !Number.isNaN(value.priceMax)
          ? value.priceMax
          : null,
      ...(showPotterId || potters.length > 0
        ? {
            potterId:
              typeof value.potterId === 'number' &&
              !Number.isNaN(value.potterId)
                ? value.potterId
                : null,
          }
        : {}),
      sort: value.sort ?? 'newest',
    }),
    [
      value.q,
      value.category,
      value.style,
      value.active,
      value.priceMin,
      value.priceMax,
      value.potterId,
      value.sort,
      showPotterId,
      potters.length,
    ]
  )

  const { register, handleSubmit, reset } = useForm<FormValues>({
    defaultValues,
  })

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  const onSubmit = handleSubmit((data) => {
    const next: ProductFilters = {
      ...value,
      q: data.q.trim() === '' ? null : data.q.trim(),
      category: data.category === '' ? null : data.category,
      style: showStyle
        ? data.style === ''
          ? null
          : data.style
        : (value.style ?? null),
      active: showActive
        ? data.active === ''
          ? null
          : data.active === 'true'
        : (value.active ?? null),
      priceMin: data.priceMin ?? null,
      priceMax:
        data.priceMax === null || data.priceMax === 0 ? null : data.priceMax,
      ...(showPotterId || potters.length > 0
        ? { potterId: data.potterId ?? null }
        : {}),
      sort: data.sort && data.sort !== 'newest' ? data.sort : null,
    }
    onSearch(next)
  })

  const onClear = () => {
    reset({
      q: '',
      category: '',
      style: '',
      active: '',
      priceMin: null,
      priceMax: null,
      ...(showPotterId || potters.length > 0 ? { potterId: null } : {}),
      sort: 'newest',
    })
    onSearch({
      q: null,
      category: null,
      style: null,
      active: null,
      priceMin: null,
      priceMax: null,
      ...(showPotterId || potters.length > 0 ? { potterId: null } : {}),
      sort: null,
    })
  }

  const categoryLabel = (c: string) => productCategoryLabel(tCategory, c)

  const activeCategory = value.category ?? ''
  const activeFilterCount = [
    value.q,
    value.style,
    value.active !== null && value.active !== undefined ? 'active' : null,
    value.priceMin,
    value.priceMax,
    value.potterId,
    value.sort && value.sort !== 'newest' ? value.sort : null,
  ].filter((v) => v !== null && v !== undefined && v !== '').length

  const pageSizeOptions = useMemo(() => {
    const base = [12, 24, 36, 48]
    return base.includes(limit) ? base : [...base, limit].sort((a, b) => a - b)
  }, [limit])

  const selectCategoryPill = (nextCategory: string) => {
    onSearch({
      ...value,
      category: nextCategory === '' ? null : nextCategory,
    })
  }

  return (
    <section className="px-4 py-4 sm:py-5 sm:px-6 lg:px-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-white/85 dark:bg-[#201d1a]/90 backdrop-blur">
      {categories.length > 0 && (
        <div
          className="max-w-7xl mx-auto flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-2 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-stone-200 dark:border-stone-800 no-scrollbar"
          role="group"
        >
          <button
            type="button"
            onClick={() => selectCategoryPill('')}
            aria-pressed={activeCategory === ''}
            className={`shrink-0 min-h-9 sm:min-h-8 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              activeCategory === ''
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
            }`}
          >
            {t('category.all')}
          </button>
          {categories.map((c) => {
            const selected = activeCategory === c
            return (
              <button
                key={c}
                type="button"
                onClick={() => selectCategoryPill(c)}
                aria-pressed={selected}
                className={`shrink-0 min-h-9 sm:min-h-8 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
                }`}
              >
                {categoryLabel(c)}
              </button>
            )
          })}
        </div>
      )}

      {/* Mobile collapsible filter trigger */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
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
          <span>
            {t('search.apply')} &amp; {t('sort.label')}
          </span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-[#9A4D2A] dark:bg-[#d47b52] text-white text-xs font-semibold tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2">
          <label
            htmlFor="page-size-mobile"
            className="text-xs font-medium text-stone-600 dark:text-stone-400"
          >
            {t('pagination.pageSize')}
          </label>
          <select
            id="page-size-mobile"
            value={limit}
            onChange={(e) => onChangeLimit(Number(e.target.value))}
            className="rounded-md border border-stone-300 dark:border-stone-700 px-2.5 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          void onSubmit(e)
        }}
        noValidate
        className={filtersOpen ? 'block mt-4 md:mt-0' : 'hidden md:block'}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
          {/* Search */}
          <div className="md:col-span-2">
            <label
              className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              htmlFor="pfb-name"
            >
              {t('search.label')}
            </label>
            <input
              id="pfb-name"
              type="text"
              {...register('q')}
              className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
              placeholder={t('search.placeholder')}
            />
          </div>

          {/* Sort */}
          <div>
            <label
              className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              htmlFor="pfb-sort"
            >
              {t('sort.label')}
            </label>
            <select
              id="pfb-sort"
              {...register('sort')}
              onChange={(e) => {
                const nextSort = e.target.value as ProductSortOption
                onSearch({
                  ...value,
                  sort: nextSort === 'newest' ? null : nextSort,
                })
              }}
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            >
              <option value="newest">{t('sort.newest')}</option>
              <option value="price_asc">{t('sort.priceAsc')}</option>
              <option value="price_desc">{t('sort.priceDesc')}</option>
            </select>
          </div>

          {potters.length > 0 && !showPotterId ? (
            <div>
              <label
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-potter-select"
              >
                {t('potterSelect.label')}
              </label>
              <select
                id="pfb-potter-select"
                value={value.potterId ?? ''}
                onChange={(e) => {
                  const nextId = e.target.value ? Number(e.target.value) : null
                  onSearch({
                    ...value,
                    potterId: nextId,
                  })
                }}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
              >
                <option value="">{t('potterSelect.all')}</option>
                {potters.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {showStyle ? (
            <div>
              <label
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-style"
              >
                {t('style.label')}
              </label>
              <select
                id="pfb-style"
                {...register('style')}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
              >
                <option value="">{t('style.all')}</option>
                {styles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {showActive ? (
            <div>
              <label
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-active"
              >
                {t('active.label')}
              </label>
              <select
                id="pfb-active"
                {...register('active')}
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
              >
                <option value="">{t('active.all')}</option>
                <option value="true">{t('active.true')}</option>
                <option value="false">{t('active.false')}</option>
              </select>
            </div>
          ) : null}

          {/* Price min */}
          <div>
            <label
              className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              htmlFor="pfb-min"
            >
              {t('price.minLabel')}
            </label>
            <input
              id="pfb-min"
              type="text"
              inputMode="numeric"
              pattern="\d*"
              {...register('priceMin', {
                setValueAs: (v) => (v === '' ? null : Number(v)),
              })}
              className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 px-3 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            />
          </div>

          {/* Price max */}
          <div>
            <label
              className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
              htmlFor="pfb-max"
            >
              {t('price.maxLabel')}
            </label>
            <input
              id="pfb-max"
              type="text"
              inputMode="numeric"
              pattern="\d*"
              {...register('priceMax', {
                setValueAs: (v) => (v === '' ? null : Number(v)),
              })}
              className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 px-3 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            />
          </div>

          {showPotterId && (
            <div>
              <label
                className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-potter"
              >
                {t('potter.label')}
              </label>
              <input
                id="pfb-potter"
                type="text"
                inputMode="numeric"
                pattern="\d*"
                {...register('potterId', {
                  setValueAs: (v) => (v === '' ? null : Number(v)),
                })}
                className="w-full h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 px-3 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
                placeholder={t('potter.placeholder')}
              />
            </div>
          )}

          {/* Actions (Search/Clear) */}
          <div className="md:col-start-5 md:col-span-2 flex md:justify-end md:self-end">
            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                type="submit"
                className="flex-1 md:flex-initial h-10 rounded-md border border-transparent bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors cursor-pointer"
              >
                {t('search.apply')}
              </button>
              <button
                type="button"
                onClick={onClear}
                className="flex-1 md:flex-initial h-10 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 px-4 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors cursor-pointer"
              >
                {t('clear')}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom row: page size + optional top pagination */}
        <div className="mt-4 hidden md:grid md:grid-cols-2 items-center">
          <div className="flex items-center space-x-2">
            <label
              htmlFor="page-size"
              className="text-sm font-medium text-stone-700 dark:text-stone-300"
            >
              {t('pagination.pageSize')}
            </label>
            <select
              id="page-size"
              value={limit}
              onChange={(e) => onChangeLimit(Number(e.target.value))}
              className="rounded-md border border-stone-300 dark:border-stone-700 px-3 py-1.5 bg-white dark:bg-[#161412] text-sm leading-5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {showTopPagination ? (
            <div className="flex justify-end items-center text-sm text-stone-700 dark:text-stone-300">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChangePage(page - 1)}
                className="h-9 rounded-md border border-stone-300 dark:border-stone-700 px-3 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {t('pagination.prev')}
              </button>
              <span className="mx-4 tabular-nums">
                {t('pagination.pageOf', {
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
                {t('pagination.next')}
              </button>
            </div>
          ) : (
            <div className="flex justify-end items-center text-sm text-stone-500 dark:text-stone-400 tabular-nums">
              {t('pagination.pageOf', {
                page,
                totalPages: Math.max(totalPages, 1),
              })}
            </div>
          )}
        </div>
      </form>
    </section>
  )
}
