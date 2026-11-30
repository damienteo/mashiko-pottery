import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { getLocale, getTranslations } from 'next-intl/server'

export default async function HeritageBanner() {
  const t = await getTranslations('home.heritage')
  const locale = await getLocale()

  return (
    <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white dark:bg-[#1b1815] border-t border-stone-200 dark:border-stone-800">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
          <SmartImage
            src="/images/pottery-fallback.webp"
            alt={t('imageAlt')}
            fill
            className="object-cover"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </div>
        <div className="flex flex-col justify-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A4D2A] dark:text-[#d47b52] font-semibold mb-3">
            {t('eyebrow')}
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4 leading-snug">
            {t('title')}
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-base leading-relaxed mb-7">
            {t('body')}
          </p>
          <div className="flex flex-wrap gap-3">
            <IntentLink
              href={`/${locale}/about`}
              className="bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white px-5 py-2.5 rounded-md text-sm font-medium transition-colors"
            >
              {t('ctaPrimary')}
            </IntentLink>
            <IntentLink
              href={`/${locale}/products`}
              className="border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 hover:border-stone-900 dark:hover:border-stone-400 px-5 py-2.5 rounded-md text-sm font-medium transition-colors"
            >
              {t('ctaSecondary')}
            </IntentLink>
          </div>
        </div>
      </div>
    </section>
  )
}
