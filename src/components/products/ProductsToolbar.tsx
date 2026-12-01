'use client'

import { useEffect, useMemo } from 'react'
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
  page = 1,
  totalPages = 0,
  limit = 10,
  onChangePage = () => {},
  onChangeLimit = () => {},
}: ProductsToolbarProps) {
  const t = useTranslations('products.toolbar')
  const tCategory = useTranslations('products.categories')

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

  const selectCategoryPill = (nextCategory: string) => {
    onSearch({
      ...value,
      category: nextCategory === '' ? null : nextCategory,
    })
  }

  return (
    <section className="px-4 py-5 sm:px-6 lg:px-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-white/85 dark:bg-[#201d1a]/90 backdrop-blur">
      {categories.length > 0 && (
        <div
          className="max-w-7xl mx-auto flex flex-wrap items-center gap-2 pb-4 mb-4 border-b border-stone-200 dark:border-stone-800"
          role="group"
        >
          <button
            type="button"
            onClick={() => selectCategoryPill('')}
            aria-pressed={activeCategory === ''}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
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
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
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
      <form
        onSubmit={(e) => {
          void onSubmit(e)
        }}
        noValidate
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
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 py-2 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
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
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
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
                className="w-full rounded-md border border-stone-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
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
                className="block text-sm font-medium text-gray-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-style"
              >
                {t('style.label')}
              </label>
              <select
                id="pfb-style"
                {...register('style')}
                className="w-full rounded border border-gray-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100"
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
                className="block text-sm font-medium text-gray-700 dark:text-stone-300 mb-1"
                htmlFor="pfb-active"
              >
                {t('active.label')}
              </label>
              <select
                id="pfb-active"
                {...register('active')}
                className="w-full rounded border border-gray-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100"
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
              className="block text-sm font-medium text-gray-700 dark:text-stone-300 mb-1"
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
              className="w-full rounded border border-gray-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-stone-400"
            />
          </div>

          {/* Price max */}
          <div>
            <label
              className="block text-sm font-medium text-gray-700 dark:text-stone-300 mb-1"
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
              className="w-full rounded border border-gray-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-stone-400"
            />
          </div>

          {showPotterId && (
            <div>
              <label
                className="block text-sm font-medium text-gray-700 dark:text-stone-300 mb-1"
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
                className="w-full rounded border border-gray-300 dark:border-stone-700 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-stone-400"
                placeholder={t('potter.placeholder')}
              />
            </div>
          )}

          {/* Actions (Search/Clear) */}
          <div className="md:col-start-5 md:col-span-2 flex md:justify-end md:self-end">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-2 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors cursor-pointer"
              >
                {t('search.apply')}
              </button>
              <button
                type="button"
                onClick={onClear}
                className="rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors cursor-pointer"
              >
                {t('clear')}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom row: page size + pagination */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 items-center">
          <div className="flex items-center space-x-2">
            <label
              htmlFor="page-size"
              className="text-sm font-medium text-gray-700 dark:text-stone-300"
            >
              {t('pagination.pageSize')}
            </label>
            <select
              id="page-size"
              value={limit}
              onChange={(e) => onChangeLimit(Number(e.target.value))}
              className="rounded border border-gray-300 dark:border-stone-700 px-3 py-2 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100"
            >
              {[10, 20, 30, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 md:mt-0 flex justify-end items-center text-sm text-gray-700 dark:text-stone-300">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onChangePage(page - 1)}
              className="rounded border border-gray-300 dark:border-stone-700 px-3 py-1 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('pagination.prev')}
            </button>
            <span className="mx-4">
              {t('pagination.pageOf', {
                page,
                totalPages: Math.max(totalPages, 1),
              })}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || totalPages === 0}
              onClick={() => onChangePage(page + 1)}
              className="rounded border border-gray-300 dark:border-stone-700 px-3 py-1 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('pagination.next')}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
