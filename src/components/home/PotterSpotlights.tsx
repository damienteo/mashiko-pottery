import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'
import SmartImage from '@/components/ui/SmartImage'
import { localizedText } from '@/lib/catalog/serialize'
import { toR2ThumbUrl } from '@/lib/r2/urls'
import type { Potter } from '@/types/potter'

export default async function PotterSpotlights({
  potters,
}: {
  potters: Potter[]
}) {
  const t = await getTranslations()
  const locale = await getLocale()

  if (potters.length === 0) {
    return (
      <section className="py-14 bg-[#faf7f2] dark:bg-[#161412] border-t border-stone-200 dark:border-stone-800 min-h-[24rem]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-serif font-semibold text-center text-stone-900 dark:text-stone-100 mb-8">
            {t('potterSpotlights.title')}
          </h2>
          <p className="text-center text-stone-500 dark:text-stone-400">
            {t('potterSpotlights.empty')}
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="py-14 bg-[#faf7f2] dark:bg-[#161412] border-t border-stone-200 dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100">
              {t('potterSpotlights.title')}
            </h2>
            <p className="mt-1 italic text-stone-600 dark:text-stone-400">
              {t('potterSpotlights.subtitle')}
            </p>
          </div>
          <IntentLink
            href={`/${locale}/potters`}
            className="inline-flex items-center justify-center self-start sm:self-auto px-5 py-2.5 rounded-md border border-stone-900 dark:border-stone-300 text-stone-900 dark:text-stone-100 text-sm font-medium hover:bg-stone-900 hover:text-white dark:hover:bg-stone-100 dark:hover:text-stone-900 transition-colors"
          >
            {t('potterSpotlights.viewAll')}
          </IntentLink>
        </div>
        <div className="flex flex-nowrap overflow-x-auto snap-x gap-4 -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-8 thumbnail-scroll">
          {potters.map((potter) => {
            const styleText = localizedText(potter.style, locale)
            return (
              <IntentLink
                key={potter.id}
                href={`/${locale}/potters/${potter.id}`}
                className="group block w-[76vw] shrink-0 snap-start md:w-auto"
              >
                <div className="w-full aspect-square mb-4 relative rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
                  <SmartImage
                    src={
                      potter.imageUrl
                        ? toR2ThumbUrl(potter.imageUrl)
                        : '/images/potter-fallback.webp'
                    }
                    alt={potter.name[locale as keyof typeof potter.name]}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    sizes="(min-width: 768px) 33vw, 76vw"
                  />
                </div>
                <h3 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-1">
                  {potter.name[locale as keyof typeof potter.name]}
                </h3>
                {styleText ? (
                  <p className="inline-block rounded-full bg-stone-200/70 dark:bg-stone-800 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:text-stone-300 mb-2">
                    {styleText}
                  </p>
                ) : null}
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                  {potter.bio[locale as keyof typeof potter.bio]}
                </p>
              </IntentLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
