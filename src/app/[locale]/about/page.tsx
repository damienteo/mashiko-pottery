import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import SmartImage from '@/components/ui/SmartImage'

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
  const values = t.raw('values') as ValueItem[]

  return (
    <div className="bg-white dark:bg-[#161412]">
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-stone-400 mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-stone-100 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-gray-600 dark:text-stone-400 leading-relaxed mb-10">
          {t('subtitle')}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-12">
          <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
            <SmartImage
              src="/home/hero-banner.webp"
              alt={t('title')}
              fill
              className="object-cover"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </div>
          <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-800">
            <SmartImage
              src="/pottery/vase1.png"
              alt={t('storyTitle')}
              fill
              className="object-cover"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-stone-800 pt-10 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-stone-100 mb-4">
            {t('storyTitle')}
          </h2>
          <div className="space-y-4 text-gray-700 dark:text-stone-300 leading-relaxed">
            <p>{t('storyParagraph1')}</p>
            <p>{t('storyParagraph2')}</p>
          </div>
        </div>

        <div className="border-t border-gray-200 dark:border-stone-800 pt-10 mb-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-stone-100 mb-6">
            {t('valuesTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-gray-200 dark:border-stone-800 bg-gray-50 dark:bg-[#201d1a] p-6"
              >
                <h3 className="text-lg font-bold text-gray-900 dark:text-stone-100 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-stone-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-gray-900 dark:bg-[#24201c] dark:border dark:border-stone-800 text-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2">
              {t('ctaTitle')}
            </h2>
            <p className="text-gray-300 text-sm sm:text-base">
              {t('ctaDescription')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href={`/${locale}/products`}
              className="px-5 py-2.5 rounded-md bg-white text-gray-900 text-sm font-medium hover:bg-gray-100 transition-colors"
            >
              {t('ctaBrowse')}
            </Link>
            <Link
              href={`/${locale}/potters`}
              className="px-5 py-2.5 rounded-md border border-gray-600 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
            >
              {t('ctaPotters')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
