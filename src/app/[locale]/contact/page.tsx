import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { routing } from '@/i18n/routing'
import ContactClient from './ContactClient'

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
    namespace: 'pages.contact.meta',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, messages] = await Promise.all([
    getTranslations('pages.contact'),
    getMessages(),
  ])
  const contactFormMessages = {
    pages: {
      contact: {
        form: (
          (messages as Record<string, Record<string, Record<string, unknown>>>)
            .pages?.contact ?? {}
        ).form,
      },
    },
  }

  return (
    <div className="bg-gray-50 dark:bg-[#161412]">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-stone-400 mb-3">
            {t('eyebrow')}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-stone-100 mb-4">
            {t('title')}
          </h1>
          <p className="text-lg text-gray-600 dark:text-stone-400 leading-relaxed">
            {t('subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <NextIntlClientProvider
              locale={locale}
              messages={contactFormMessages}
            >
              <ContactClient />
            </NextIntlClientProvider>
          </div>

          <aside className="rounded-lg border border-gray-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-stone-100">
              {t('studioTitle')}
            </h2>
            <div className="text-sm text-gray-600 dark:text-stone-400 space-y-2">
              <p>{t('studioLocation')}</p>
              <p>{t('studioHours')}</p>
              <p className="font-medium text-gray-900 dark:text-stone-100">
                {t('studioEmail')}
              </p>
            </div>
            <div className="border-t border-gray-200 dark:border-stone-800 pt-4 text-xs text-gray-500 dark:text-stone-400 leading-relaxed">
              {t('demoNotice')}
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
