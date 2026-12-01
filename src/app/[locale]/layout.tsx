import type { Metadata } from 'next'
import { Suspense } from 'react'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { NextIntlClientProvider, hasLocale } from 'next-intl'
import { routing } from '@/i18n/routing'
import { notFound } from 'next/navigation'
import { SpeedInsights } from '@vercel/speed-insights/next'
import dynamic from 'next/dynamic'
import { Inter, Playfair_Display } from 'next/font/google'

import Analytics from './ClientAnalytics'
import StoreProvider from './StoreProvider'
import Navbar from '@/components/layout/Navbar'
import DemoBanner from '@/components/layout/DemoBanner'
import Footer from '@/components/layout/Footer'
import {
  NavigationPendingMain,
  NavigationPendingProvider,
} from '@/components/navigation/NavigationPendingProvider'
import './globals.css'

const AuthLoader = dynamic(() => import('@/components/auth/AuthLoader'))
const ToasterContainer = dynamic(() =>
  import('@/components/ui/Toast').then((mod) => mod.ToasterContainer)
)

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  const t = await getTranslations({
    locale,
    namespace: 'meta.home',
  })
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_URL || 'https://mashiko-pottery.com'
  ).replace(/\/+$/, '')
  const languages = Object.fromEntries(
    routing.locales.map((loc) => [loc, `${baseUrl}/${loc}`])
  )

  return {
    metadataBase: new URL(baseUrl),
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages,
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
    },
  }
}

interface RootLayoutProps {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function RootLayout({
  children,
  params,
}: RootLayoutProps) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  setRequestLocale(locale)
  const messages = (await getMessages()) as Record<string, unknown>
  const adminMsg = (messages.admin ?? {}) as Record<string, unknown>
  const sellerMsg = (messages.seller ?? {}) as Record<string, unknown>

  // Ship only namespaces needed by public client components; server-only
  // namespaces (meta, home, featured, howItWorks, shipping, shippingGuarantee,
  // testimonials, pages) and full admin/seller bundles stay off public HTML.
  const clientMessages = {
    common: messages.common,
    status: messages.status,
    cart: messages.cart,
    checkout: messages.checkout,
    product: messages.product,
    products: messages.products,
    potter: messages.potter,
    potters: messages.potters,
    profile: messages.profile,
    register: messages.register,
    newsletter: messages.newsletter,
    footer: messages.footer,
    admin: { nav: adminMsg.nav },
    seller: { nav: sellerMsg.nav },
  }

  // Latin only: CJK glyphs use the locale system stacks in globals.css.
  // Instantiating Noto here would emit every unicode-range @font-face on
  // every locale, including the unused family's CSS.
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${playfair.variable} antialiased`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://res.cloudinary.com"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="flex flex-col min-h-screen bg-[#faf7f2] text-stone-900 dark:bg-[#161412] dark:text-stone-100">
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <StoreProvider>
            <AuthLoader />
            {process.env.NEXT_PUBLIC_GA_ID ? (
              <Suspense fallback={null}>
                <Analytics />
              </Suspense>
            ) : null}
            <NavigationPendingProvider>
              <Navbar />
              <DemoBanner />
              <ToasterContainer />
              <NavigationPendingMain>{children}</NavigationPendingMain>
              <Footer />
            </NavigationPendingProvider>
          </StoreProvider>
        </NextIntlClientProvider>
        {process.env.NODE_ENV === 'production' ? <SpeedInsights /> : null}
      </body>
    </html>
  )
}
