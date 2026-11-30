import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'

interface ShippingSection {
  title: string
  body: string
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
    namespace: 'pages.shipping.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function ShippingPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('pages.shipping')
  const sections = t.raw('sections') as ShippingSection[]

  return (
    <div className="bg-white">
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
          {t('eyebrow')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
          {t('title')}
        </h1>
        <p className="text-lg text-gray-600 leading-relaxed mb-8">
          {t('subtitle')}
        </p>

        <div className="mb-10 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t('demoNotice')}
        </div>

        <div className="space-y-8">
          {sections.map((section, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-gray-200 bg-gray-50/70 p-6"
            >
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {section.title}
              </h2>
              <p className="text-gray-700 leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
