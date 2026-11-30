import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'

interface FaqItem {
  question: string
  answer: string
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
    namespace: 'pages.faq.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('pages.faq')
  const items = t.raw('items') as FaqItem[]

  return (
    <div className="bg-white">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-10">
          {t('subtitle')}
        </p>

        <dl className="divide-y divide-gray-200 border-t border-b border-gray-200">
          {items.map((item, idx) => (
            <div key={idx} className="py-6">
              <dt className="text-lg font-bold text-gray-900 mb-2">
                {item.question}
              </dt>
              <dd className="text-gray-600 leading-relaxed">{item.answer}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 rounded-lg bg-gray-50 border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-gray-700 text-sm sm:text-base">
            {t('contactPrompt')}
          </p>
          <Link
            href={`/${locale}/contact`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors shrink-0"
          >
            {t('contactLink')}
          </Link>
        </div>
      </section>
    </div>
  )
}
