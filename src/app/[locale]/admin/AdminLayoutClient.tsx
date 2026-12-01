'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
interface AdminLayoutClientProps {
  children: React.ReactNode
}

export default function AdminLayoutClient({
  children,
}: AdminLayoutClientProps) {
  const locale = useLocale()
  const path = usePathname()
  // Scope translations to the 'admin' namespace
  const t = useTranslations('admin')

  const navItems = [
    {
      href: `/${locale}/admin/products`,
      label: t('nav.products.headline'),
    },
    {
      href: `/${locale}/admin/products/create`,
      label: t('nav.products.create'),
    },
    {
      href: `/${locale}/admin/potters`,
      label: t('nav.potters.headline'),
    },
    {
      href: `/${locale}/admin/potters/create`,
      label: t('nav.potters.create'),
    },
    {
      href: `/${locale}/admin/orders`,
      label: t('nav.orders.headline'),
    },
    {
      href: `/${locale}/admin/payouts`,
      label: t('nav.payouts.headline'),
    },
  ]

  return (
    <div className="min-h-screen bg-[#faf7f2] dark:bg-[#161412] flex flex-col">
      <header className="bg-[#f4efe8] dark:bg-[#1c1916] border-b border-stone-200 dark:border-stone-800">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-4 sm:gap-6 text-sm font-medium">
          {navItems.map(({ href, label }) => {
            const isActive = path === href
            return (
              <Link
                key={href}
                href={href}
                className={`transition-colors ${
                  isActive
                    ? 'text-[#9A4D2A] dark:text-[#d47b52] font-semibold underline underline-offset-4'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {label}
              </Link>
            )
          })}
        </nav>
      </header>
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 bg-[#faf7f2] dark:bg-[#161412]">
        {children}
      </main>
    </div>
  )
}
