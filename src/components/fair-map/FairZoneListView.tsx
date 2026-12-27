'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { FAIR_ZONES } from '@/constants/fairZones'
import { localizedText } from '@/lib/catalog/serialize'
import { shortStyleLabel } from '@/lib/fairMap/filterStalls'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import type { FairStallItem, FairZoneKey } from '@/types/fairMap'
import type { Locale } from '@/types/i18n'

interface FairZoneListViewProps {
  stalls: readonly FairStallItem[]
  locale: Locale
  onShowOnMap: (stall: FairStallItem) => void
}

export default function FairZoneListView({
  stalls,
  locale,
  onShowOnMap,
}: FairZoneListViewProps) {
  const t = useTranslations('fairMap.card')

  const stallsByZone = useMemo(() => {
    const grouped = new Map<FairZoneKey, FairStallItem[]>()
    for (const stall of stalls) {
      const list = grouped.get(stall.zoneKey)
      if (list) {
        list.push(stall)
      } else {
        grouped.set(stall.zoneKey, [stall])
      }
    }
    return grouped
  }, [stalls])

  if (stalls.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] p-10 text-center">
        <p className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100">
          {t('noResultsTitle')}
        </p>
        <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
          {t('noResultsDescription')}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-10" data-testid="fair-zone-list">
      {FAIR_ZONES.map((zone) => {
        const zoneStalls = stallsByZone.get(zone.key) ?? []
        if (zoneStalls.length === 0) return null

        return (
          <section key={zone.key} aria-labelledby={`zone-heading-${zone.key}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-5 border-b border-stone-200 dark:border-stone-800">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: zone.color }}
                />
                <h2
                  id={`zone-heading-${zone.key}`}
                  className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100"
                >
                  {zone.name[locale]}
                </h2>
                <span className="rounded-full bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                  {zoneStalls.length}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                {zone.tagline[locale]}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {zoneStalls.map((stall) => {
                const potterName = localizedText(stall.potter.name, locale)
                const photo = stall.potter.imageUrl
                const styleLabel = stall.potter.style
                  ? shortStyleLabel(localizedText(stall.potter.style, locale))
                  : ''

                return (
                  <article
                    key={stall.id}
                    style={{
                      contentVisibility: 'auto',
                      containIntrinsicSize: '280px 420px',
                    }}
                    className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1c19] transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-[3/4] w-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                      {photo ? (
                        <SmartImage
                          src={toR2ThumbUrl(photo)}
                          alt={potterName}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 gap-3">
                      <div>
                        <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          {stall.zoneName[locale]}
                        </p>
                        <h3 className="mt-0.5 text-base font-serif font-semibold text-stone-900 dark:text-stone-100">
                          <IntentLink
                            href={`/${locale}/potters/${stall.potterId}`}
                            className="hover:underline underline-offset-4"
                          >
                            {potterName}
                          </IntentLink>
                        </h3>
                        {styleLabel ? (
                          <IntentLink
                            href={`/${locale}/glazes`}
                            className="mt-2 inline-flex items-center gap-1 rounded-full bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 text-[11px] font-medium text-[#8a4120] dark:text-[#e69a74] hover:underline"
                          >
                            {styleLabel}
                          </IntentLink>
                        ) : null}
                      </div>

                      <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                        <button
                          type="button"
                          onClick={() => onShowOnMap(stall)}
                          className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                        >
                          {t('showOnMap')}
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <IntentLink
                            href={`/${locale}/potters/${stall.potterId}`}
                            className="inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-center"
                          >
                            {t('viewProfile')}
                          </IntentLink>
                          <IntentLink
                            href={`/${locale}/potters/${stall.potterId}#works`}
                            className="inline-flex items-center justify-center rounded-lg bg-[#9A4D2A] dark:bg-[#d47b52] px-2.5 py-1.5 text-[11px] font-semibold text-white dark:text-stone-950 hover:bg-[#823f21] dark:hover:bg-[#e08b63] transition-colors text-center"
                          >
                            {t('shopYearRound')}
                          </IntentLink>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}
