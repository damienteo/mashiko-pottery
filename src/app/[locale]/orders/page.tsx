import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { buildClientMessages } from '@/lib/i18n/clientMessages'
import OrdersClient from './OrdersClient'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'checkout.history' })
  return {
    title: `${t('title')} – Mashiko Concept Demo`,
    description: t('subtitle'),
  }
}

export default async function OrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const messages = (await getMessages()) as Record<string, unknown>
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={buildClientMessages(messages, ['checkout'])}
    >
      <OrdersClient />
    </NextIntlClientProvider>
  )
}
