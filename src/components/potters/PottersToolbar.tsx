'use client'

import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import type { PotterFilters } from '@/types/common'

export type PottersToolbarProps = {
  value: PotterFilters
  onSearch: (next: PotterFilters) => void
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
  page = 1,
  totalPages = 0,
  limit = 9,
  onChangePage = () => {},
  onChangeLimit = () => {},
}: PottersToolbarProps) {
  const t = useTranslations('potters.toolbar')
  const tPagination = useTranslations('products.toolbar.pagination')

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
    <section className="px-4 py-5 sm:px-6 lg:px-8 rounded-lg border border-stone-200 dark:border-stone-800 bg-white/85 dark:bg-[#201d1a]/90 backdrop-blur">
      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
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
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-[#9A4D2A]/40"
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
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-[#9A4D2A]/40"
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
              className="w-full rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161412] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#9A4D2A]/40"
            >
              <option value="">{t('status.all')}</option>
              <option value="true">{t('status.active')}</option>
              <option value="false">{t('status.inactive')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-2 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors cursor-pointer"
            >
              {t('apply')}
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

        <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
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
              className="rounded border border-stone-300 dark:border-stone-700 px-3 py-1.5 bg-white dark:bg-[#161412] text-stone-900 dark:text-stone-100"
            >
              {[9, 12, 24, 36].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end text-sm text-stone-700 dark:text-stone-300">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onChangePage(page - 1)}
              className="rounded border border-stone-300 dark:border-stone-700 px-3 py-1 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
              className="rounded border border-stone-300 dark:border-stone-700 px-3 py-1 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {tPagination('next')}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
