'use client'

import React from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'

interface SellerLayoutClientProps {
  children: React.ReactNode
}

export default function SellerLayoutClient({
  children,
}: SellerLayoutClientProps) {
  const locale = useLocale()
  const t = useTranslations('seller.nav')
  const path = usePathname()
  const base = `/${locale}/seller`

  const navItems = [
    { href: `${base}/profile`, label: t('profile') },
    { href: `${base}/inventory`, label: t('inventory') },
    { href: `${base}/payouts`, label: t('payoutHistory') },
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
        <div className="max-w-7xl mx-auto space-y-6 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] shadow-xs p-5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
