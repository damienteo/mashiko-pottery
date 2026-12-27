import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import SmartImage from '@/components/ui/SmartImage'
import IntentLink from '@/components/ui/IntentLink'
import Breadcrumb from '@/components/ui/Breadcrumb'

interface ValueItem {
  title: string
  description: string
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({
    locale,
    namespace: 'pages.about.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('pages.about')
  const tProduct = await getTranslations('product')
  const values = t.raw('values') as ValueItem[]

  return (
    <div className="bg-[#faf7f2] dark:bg-[#161412]">
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <Breadcrumb
          items={[
            { label: tProduct('home'), href: `/${locale}` },
            { label: t('title') },
          ]}
          className="mb-6"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#d47b52] mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
          {t('subtitle')}
        </p>

        <div
          role="note"
          className="mb-10 rounded-lg border border-amber-300/70 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3.5 text-sm text-amber-950 dark:text-amber-200 leading-relaxed"
        >
          {t('sampleDataNotice')}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-12">
          <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
            <SmartImage
              src="/home/hero-banner.webp"
              alt={t('title')}
              fill
              className="object-cover"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </div>
          <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
            <SmartImage
              src="/pottery/vase1.webp"
              alt={t('storyTitle')}
              fill
              className="object-cover"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </div>
        </div>

        <div className="border-t border-stone-200 dark:border-stone-800 pt-10 mb-12">
          <h2 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-4">
            {t('storyTitle')}
          </h2>
          <div className="space-y-4 text-stone-700 dark:text-stone-300 leading-relaxed max-w-prose">
            <p>{t('storyParagraph1')}</p>
            <p>{t('storyParagraph2')}</p>
          </div>
        </div>

        <div className="border-t border-stone-200 dark:border-stone-800 pt-10 mb-12">
          <h2 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-6">
            {t('valuesTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6"
              >
                <h3 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-stone-900 dark:bg-[#24201c] dark:border dark:border-stone-800 text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-semibold mb-2">
              {t('ctaTitle')}
            </h2>
            <p className="text-stone-300 text-sm sm:text-base">
              {t('ctaDescription')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <IntentLink
              href={`/${locale}/products`}
              className="inline-flex items-center justify-center min-h-10 px-5 py-2.5 rounded-md bg-white text-stone-900 text-sm font-medium hover:bg-stone-100 transition-colors"
            >
              {t('ctaBrowse')}
            </IntentLink>
            <IntentLink
              href={`/${locale}/potters`}
              className="inline-flex items-center justify-center min-h-10 px-5 py-2.5 rounded-md border border-stone-600 text-white text-sm font-medium hover:bg-stone-800 transition-colors"
            >
              {t('ctaPotters')}
            </IntentLink>
          </div>
        </div>
      </section>
    </div>
  )
}
