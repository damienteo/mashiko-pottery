'use client'

import { useCallback, useRef, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useLocale } from 'next-intl'
import { routing } from '@/i18n/routing'
import { useNavigationPending } from '@/components/navigation/NavigationPendingProvider'

export function buildLocaleTarget(
  path: string,
  search: string,
  newLocale: string
): string {
  // Build a new URL preserving the "rest" of the path beyond the locale
  // e.g. path "/zh/products/5" -> segments ["", "zh", "products", "5"]
  const parts = path.split('/')
  // drop the first '' and the existing locale at index 1
  const rest = parts.slice(2).join('/')
  const restPath = rest ? `/${rest}` : ''
  const base = `/${newLocale}${restPath}`
  return search ? `${base}?${search}` : base
}

export default function LanguageSelector({
  className = '',
}: {
  className?: string
}) {
  const router = useRouter()
  const path = usePathname() || ''
  const searchParams = useSearchParams()
  const locale = useLocale()
  const { isPending, startNavigation } = useNavigationPending()
  const [pendingLocale, setPendingLocale] = useState<string | null>(null)
  const warmedRef = useRef<Set<string>>(new Set())

  const search = searchParams.toString()

  const warmLocales = useCallback(() => {
    for (const loc of routing.locales) {
      if (loc === locale) continue
      const target = buildLocaleTarget(path, search, loc)
      if (!warmedRef.current.has(target)) {
        warmedRef.current.add(target)
        void router.prefetch(target)
      }
    }
  }, [path, search, locale, router])

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLocale = e.target.value
    if (newLocale === locale) return
    const target = buildLocaleTarget(path, search, newLocale)
    setPendingLocale(newLocale)
    startNavigation(() => router.push(target))
  }

  return (
    <select
      value={isPending && pendingLocale ? pendingLocale : locale}
      onChange={handleChange}
      onMouseEnter={warmLocales}
      onFocus={warmLocales}
      onTouchStart={warmLocales}
      onPointerDown={warmLocales}
      disabled={isPending}
      aria-busy={isPending || undefined}
      className={`border border-stone-300 dark:border-stone-700 rounded-md px-2.5 py-1.5 bg-white/80 dark:bg-stone-900 text-stone-800 dark:text-stone-100 text-xs font-medium tracking-wider focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300 disabled:opacity-60 disabled:cursor-wait ${className}`.trim()}
      aria-label="Select language"
    >
      {routing.locales.map((loc) => (
        <option key={loc} value={loc}>
          {loc.toUpperCase()}
        </option>
      ))}
    </select>
  )
}
