'use client'

import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { useTranslations } from 'next-intl'
import { localizedText } from '@/lib/catalog/serialize'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import type { Potter } from '@/types/potter'
import type { Locale } from '@/types/i18n'

export default function PotterGrid({
  potters,
  locale,
}: {
  potters: Potter[]
  locale: Locale
}) {
  const t = useTranslations('potter')
  const tPotters = useTranslations('potters')
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
      {potters.map((potter, index) => {
        const styleText = localizedText(potter.style, locale)
        return (
          <IntentLink
            key={potter.id}
            href={`/${locale}/potters/${potter.id}`}
            className="group flex flex-col rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-[#1b1815] p-4 hover:border-[#9A4D2A]/50 dark:hover:border-[#d47b52]/50 transition-colors"
          >
            <div className="w-full aspect-square relative mb-4 overflow-hidden rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200/60 dark:border-stone-800">
              <SmartImage
                src={
                  potter.imageUrl
                    ? toR2ThumbUrl(potter.imageUrl)
                    : '/images/potter-fallback.webp'
                }
                alt={potter.name[locale]}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                sizes="(min-width: 768px) 30vw, 88vw"
                priority={index === 0}
                fetchPriority={index === 0 ? 'high' : undefined}
              />
            </div>
            <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2 group-hover:text-[#9A4D2A] dark:group-hover:text-[#d47b52] transition-colors">
              {potter.name[locale]}
            </h2>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {styleText ? (
                <p className="inline-block rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 px-2.5 py-1 text-xs font-medium text-stone-700 dark:text-stone-300 leading-snug">
                  {styleText}
                </p>
              ) : null}
              {typeof potter.inStockCount === 'number' &&
              potter.inStockCount > 0 ? (
                <span className="text-xs font-medium text-[#9A4D2A] dark:text-[#d47b52] tabular-nums">
                  {t('availableWorks', { count: potter.inStockCount })}
                </span>
              ) : null}
              {potter.active === false ? (
                <span className="inline-block rounded-full bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/60 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-300">
                  {t('inactiveStudio')}
                </span>
              ) : null}
            </div>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-2 sm:line-clamp-3 mb-4">
              {potter.bio[locale]}
            </p>
            <div className="mt-auto pt-3 border-t border-stone-100 dark:border-stone-800 text-xs font-medium text-[#9A4D2A] dark:text-[#d47b52] group-hover:underline">
              {tPotters('viewStudio')}
            </div>
          </IntentLink>
        )
      })}
    </div>
  )
}
