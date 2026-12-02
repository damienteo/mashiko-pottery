import IntentLink from '@/components/ui/IntentLink'
import SmartImage from '@/components/ui/SmartImage'
import { getLocale, getTranslations } from 'next-intl/server'

export default async function Hero() {
  const t = await getTranslations()
  const locale = await getLocale()

  return (
    <section className="relative bg-stone-900 overflow-hidden">
      <div className="w-full h-[440px] md:h-[560px] relative">
        <SmartImage
          src="/home/hero-banner-v2.webp"
          alt={t('home.tagline')}
          fill
          className="object-cover object-[center_65%]"
          sizes="100vw"
          priority
          fetchPriority="high"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/45 to-stone-950/20" />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 sm:px-6">
        <p className="text-xs sm:text-sm uppercase tracking-[0.22em] text-stone-200 mb-3 font-medium">
          {t('home.origin')}
        </p>
        <h1 className="max-w-3xl text-3xl sm:text-4xl md:text-5xl font-serif font-semibold text-white tracking-tight mb-3 leading-tight">
          {t('home.tagline')}
        </h1>
        <p className="max-w-xl text-sm sm:text-base text-stone-200/95 mb-7 leading-relaxed">
          {t('home.subtitle')}
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <IntentLink
            href={`/${locale}/products`}
            className="bg-[#faf7f2] border border-transparent text-stone-900 hover:bg-white px-6 py-3 rounded-md text-sm font-medium transition-colors"
          >
            {t('home.cta.shop')}
          </IntentLink>
          <IntentLink
            href={`/${locale}/potters`}
            className="bg-stone-950/30 border border-white/80 text-white hover:bg-white/15 px-6 py-3 rounded-md text-sm font-medium transition-colors backdrop-blur-xs"
          >
            {t('home.cta.meet')}
          </IntentLink>
        </div>
      </div>
    </section>
  )
}
