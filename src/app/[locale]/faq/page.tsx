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
    <div className="bg-[#faf7f2]">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-stone-600 leading-relaxed mb-10">
          {t('subtitle')}
        </p>

        <div className="divide-y divide-stone-200 border-t border-b border-stone-200 bg-white rounded-lg px-5 sm:px-6">
          {items.map((item, idx) => (
            <details key={idx} className="group py-5" open={idx === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base sm:text-lg font-serif font-semibold text-stone-900">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="text-stone-400 group-open:rotate-180 transition-transform"
                >
                  ▾
                </span>
              </summary>
              <p className="mt-3 text-sm sm:text-base text-stone-600 leading-relaxed">
                {item.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-lg bg-stone-100 border border-stone-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-stone-700 text-sm sm:text-base">
            {t('contactPrompt')}
          </p>
          <Link
            href={`/${locale}/contact`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors shrink-0"
          >
            {t('contactLink')}
          </Link>
        </div>
      </section>
    </div>
  )
}
