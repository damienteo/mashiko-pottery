'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { routing } from '@/i18n/routing'
import { logSelectLocale } from '@/lib/analytics'

export default function LanguageSelector({
  className = '',
}: {
  className?: string
}) {
  const router = useRouter()
  const path = usePathname() || ''
  const searchParams = useSearchParams()
  const locale = useLocale()
  const t = useTranslations('common')

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLocale = e.target.value
    logSelectLocale(locale, newLocale)
    // Build a new URL preserving the "rest" of the path beyond the locale
    // e.g. path "/zh/products/5" -> segments ["", "zh", "products", "5"]
    const parts = path.split('/')
    // drop the first '' and the existing locale at index 1
    const rest = parts.slice(2).join('/')
    const restPath = rest ? `/${rest}` : ''
    let target = `/${newLocale}${restPath}`
    const params = searchParams.toString()
    if (params) {
      target += `?${params}`
    }
    router.push(target)
  }

  return (
    <select
      value={locale}
      onChange={handleChange}
      className={`border border-stone-300 dark:border-stone-700 rounded-md px-2.5 py-1.5 bg-white/80 dark:bg-stone-900 text-stone-800 dark:text-stone-100 text-xs font-medium tracking-wider focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 ${className}`.trim()}
      aria-label={t('selectLanguage')}
    >
      {routing.locales.map((loc) => (
        <option key={loc} value={loc}>
          {loc.toUpperCase()}
        </option>
      ))}
    </select>
  )
}
