import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

export default async function ShippingGuarantee() {
  const t = await getTranslations()

  return (
    <section className="py-12 bg-stone-100 border-y border-stone-200 flex items-center justify-center">
      <div className="w-full max-w-lg px-4 flex flex-col items-center text-center">
        <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 relative flex-shrink-0">
          <Image
            src="/icons/shipping-guarantee.svg"
            alt={t('shippingGuarantee.iconAlt')}
            fill
            className="object-contain"
            sizes="56px"
          />
        </div>
        <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-semibold text-stone-900 mb-3">
          {t('shippingGuarantee.title')}
        </h2>
        <p className="text-stone-600 text-base leading-relaxed">
          {t('shippingGuarantee.description')}
        </p>
      </div>
    </section>
  )
}
