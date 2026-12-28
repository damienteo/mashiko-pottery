'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { Locale } from '@/types/i18n'
import ScaleReference from '@/components/products/ScaleReference'
import {
  cmToInches,
  getCeramicCareProfile,
  gramsToOunces,
  type CareStatus,
  type MeasurementUnit,
} from '@/lib/catalog/ceramicCare'
import { logToggleMeasurementUnit } from '@/lib/analytics'

interface ProductSpecsPanelProps {
  lengthCm?: number | null
  widthCm?: number | null
  heightCm?: number | null
  weightG?: number | null
  leadTimeDays?: number | null
  category?: string | null
  locale: Locale
}

const compactNumber = (n?: number | null) =>
  typeof n === 'number' && Number.isFinite(n) ? n : undefined

const formatNum = (n: number, locale: Locale, maxFractionDigits = 1) =>
  new Intl.NumberFormat(locale, {
    maximumFractionDigits: maxFractionDigits,
  }).format(n)

function statusBadgeClass(status: CareStatus): string {
  switch (status) {
    case 'yes':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
    case 'caution':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
    case 'no':
      return 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800/80 dark:text-stone-400 dark:border-stone-700'
  }
}

function statusIconClass(status: CareStatus): string {
  switch (status) {
    case 'yes':
      return 'text-emerald-700 dark:text-emerald-400'
    case 'caution':
      return 'text-amber-700 dark:text-amber-400'
    case 'no':
      return 'text-stone-400 dark:text-stone-500'
  }
}

export default function ProductSpecsPanel({
  lengthCm,
  widthCm,
  heightCm,
  weightG,
  leadTimeDays,
  category,
  locale,
}: ProductSpecsPanelProps) {
  const t = useTranslations('product')
  const [unit, setUnit] = useState<MeasurementUnit>('metric')

  const L = compactNumber(lengthCm)
  const W = compactNumber(widthCm)
  const H = compactNumber(heightCm)
  const rawDims = [L, W, H].filter((v): v is number => typeof v === 'number')

  const dimensionsStr = rawDims.length
    ? `${rawDims
        .map((v) => formatNum(unit === 'imperial' ? cmToInches(v) : v, locale))
        .join(' × ')} ${unit === 'imperial' ? t('unitIn') : t('unitCm')}`
    : null

  const weightNum = compactNumber(weightG)
  const weightStr =
    typeof weightNum === 'number'
      ? unit === 'imperial'
        ? `${formatNum(gramsToOunces(weightNum), locale, 1)} ${t('unitOz')}`
        : `${formatNum(weightNum, locale, 0)} ${t('unitG')}`
      : null

  const leadTimeStr =
    typeof leadTimeDays === 'number' && leadTimeDays > 0
      ? t('leadTimeValue', { days: leadTimeDays })
      : null

  const hasMeasurements = Boolean(dimensionsStr || weightStr)
  const hasSpecs = Boolean(dimensionsStr || weightStr || leadTimeStr)
  const careProfile = getCeramicCareProfile(category)

  const careItems: {
    key: 'microwave' | 'dishwasher' | 'oven' | 'directFlame'
    status: CareStatus
    icon: React.ReactNode
  }[] = [
    {
      key: 'microwave',
      status: careProfile.microwave,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
        >
          <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
          <rect x="5.5" y="8.5" width="10" height="7" rx="1" />
          <path d="M18.5 9.5h.01M18.5 13h.01" />
        </svg>
      ),
    },
    {
      key: 'dishwasher',
      status: careProfile.dishwasher,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
        >
          <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
          <path d="M3.5 8.5h17" />
          <circle cx="12" cy="14" r="3" />
          <path d="M7 6h.01M10 6h.01" />
        </svg>
      ),
    },
    {
      key: 'oven',
      status: careProfile.oven,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
        >
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M3.5 9.5h17" />
          <rect x="6.5" y="12.5" width="11" height="4.5" rx="1" />
          <path d="M7.5 7h.01M12 7h.01M16.5 7h.01" />
        </svg>
      ),
    },
    {
      key: 'directFlame',
      status: careProfile.directFlame,
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
        >
          <path d="M12 3.5c2.2 2.8 4 5.2 4 8a4 4 0 1 1-8 0c0-1.4.5-2.7 1.3-3.9.2 1.2 1 2 1.9 2.2-.3-2.1.2-4.3.8-6.3z" />
          <path d="M6.5 19.5h11" />
        </svg>
      ),
    },
  ]

  return (
    <section aria-labelledby="specs-heading">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2
          id="specs-heading"
          className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400"
        >
          {t('specsAndDetails')}
        </h2>

        {hasMeasurements && (
          <div
            role="group"
            aria-label={t('unitToggleLabel')}
            className="inline-flex items-center rounded-md border border-stone-200 dark:border-stone-700 bg-stone-100/80 dark:bg-stone-800/70 p-0.5 text-[11px] font-medium"
          >
            <button
              type="button"
              aria-pressed={unit === 'metric'}
              onClick={() => {
                if (unit !== 'metric') {
                  setUnit('metric')
                  logToggleMeasurementUnit('metric')
                }
              }}
              className={`min-h-8 px-2.5 py-1 rounded transition-colors cursor-pointer ${
                unit === 'metric'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              {t('unitMetric')}
            </button>
            <button
              type="button"
              aria-pressed={unit === 'imperial'}
              onClick={() => {
                if (unit !== 'imperial') {
                  setUnit('imperial')
                  logToggleMeasurementUnit('imperial')
                }
              }}
              className={`min-h-8 px-2.5 py-1 rounded transition-colors cursor-pointer ${
                unit === 'imperial'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              {t('unitImperial')}
            </button>
          </div>
        )}
      </div>

      {hasSpecs && (
        <>
          <dl className="divide-y divide-stone-200 dark:divide-stone-800 text-sm text-stone-700 dark:text-stone-300">
            {dimensionsStr && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500 dark:text-stone-400">
                  {t('dimensions')}
                </dt>
                <dd className="font-medium tabular-nums text-right">
                  {dimensionsStr}
                </dd>
              </div>
            )}
            {weightStr && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500 dark:text-stone-400">
                  {t('weight')}
                </dt>
                <dd className="font-medium tabular-nums text-right">
                  {weightStr}
                </dd>
              </div>
            )}
            {leadTimeStr && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-stone-500 dark:text-stone-400">
                  {t('leadTime')}
                </dt>
                <dd className="font-medium text-right">{leadTimeStr}</dd>
              </div>
            )}
          </dl>
          <ScaleReference
            widthCm={W ?? L}
            heightCm={H}
            locale={locale}
            unit={unit}
          />
        </>
      )}

      {/* Appliance Use & Care Compatibility Matrix */}
      <div className="mt-4 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#1c1916] p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2.5">
          {t('compatibility.heading')}
        </p>
        <ul className="grid grid-cols-2 gap-2">
          {careItems.map(({ key, status, icon }) => (
            <li
              key={key}
              className="flex flex-col items-start gap-1.5 rounded-md border border-stone-200/80 dark:border-stone-800 bg-white/80 dark:bg-[#221f1c] px-3 py-2.5"
            >
              <span
                className={`flex items-center gap-1.5 text-xs font-medium ${statusIconClass(status)}`}
              >
                {icon}
                <span className="text-stone-800 dark:text-stone-200">
                  {t(`compatibility.${key}`)}
                </span>
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium leading-tight ${statusBadgeClass(status)}`}
              >
                {t(`compatibility.status.${status}`)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
