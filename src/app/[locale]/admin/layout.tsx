import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { Role } from '@/generated/prisma/enums'
import { requirePageRole } from '@/lib/auth/requirePageRole'
import AdminLayoutClient from './AdminLayoutClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin [Demo] – Mashiko Concept Demo',
  description: 'Administration dashboard for Mashiko Concept Demo',
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  await requirePageRole(locale, Role.ADMIN, `/${locale}/admin`)

  const messages = await getMessages()
  return (
    <NextIntlClientProvider messages={messages}>
      <AdminLayoutClient>{children}</AdminLayoutClient>
    </NextIntlClientProvider>
  )
}
