import Image from 'next/image'
import IntentLink from '@/components/ui/IntentLink'
import { getLocale, getTranslations } from 'next-intl/server'

export default async function ShippingGuarantee() {
  const t = await getTranslations()
  const locale = await getLocale()

  return (
    <section className="py-14 bg-stone-100 dark:bg-[#201d1a] border-y border-stone-200 dark:border-stone-800 flex items-center justify-center">
      <div className="w-full max-w-2xl px-4 flex flex-col items-center text-center">
        <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 flex items-center justify-center flex-shrink-0">
          <Image
            src="/icons/shipping-guarantee.svg"
            alt={t('shippingGuarantee.iconAlt')}
            width={64}
            height={64}
            className="w-full h-full object-contain dark:invert dark:opacity-90"
          />
        </div>
        <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-3">
          {t('shippingGuarantee.title')}
        </h2>
        <p className="text-stone-600 dark:text-stone-400 text-base leading-relaxed mb-6">
          {t('shippingGuarantee.description')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-medium">
          <IntentLink
            href={`/${locale}/shipping`}
            className="text-[#9A4D2A] dark:text-[#d47b52] hover:underline"
          >
            {t('shippingGuarantee.learnMore')} →
          </IntentLink>
          <IntentLink
            href={`/${locale}/about`}
            className="text-stone-700 dark:text-stone-300 hover:underline"
          >
            {t('shippingGuarantee.ourStory')} →
          </IntentLink>
        </div>
      </div>
    </section>
  )
}
