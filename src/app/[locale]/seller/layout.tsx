import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { routing } from '@/i18n/routing'
import { getMessages, getTranslations } from 'next-intl/server'

import SellerLayoutClient from './SellerLayoutClient'

export const dynamic = 'force-dynamic'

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
    namespace: 'meta.seller.profile',
  })
  return {
    title: t('title'),
    description: t('description'),
  }
}

export default async function SellerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const messages = await getMessages()
  return (
    <NextIntlClientProvider messages={messages}>
      <SellerLayoutClient>{children}</SellerLayoutClient>
    </NextIntlClientProvider>
  )
}
