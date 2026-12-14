import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildClientMessages } from '@/lib/i18n/clientMessages'
import CartClient from './CartClient'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta.cart' })
  const title = `${t('title')} – Mashiko Concept Demo`

  return {
    title,
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description'),
    },
  }
}

export default async function CartPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const messages = (await getMessages()) as Record<string, unknown>
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={buildClientMessages(messages, ['checkout'])}
    >
      <CartClient />
    </NextIntlClientProvider>
  )
}
