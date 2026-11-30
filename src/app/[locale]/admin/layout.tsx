import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import AdminLayoutClient from './AdminLayoutClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin – Mashiko Pottery',
  description: 'Administration dashboard for Mashiko Pottery',
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const messages = await getMessages()
  return (
    <NextIntlClientProvider messages={messages}>
      <AdminLayoutClient>{children}</AdminLayoutClient>
    </NextIntlClientProvider>
  )
}
