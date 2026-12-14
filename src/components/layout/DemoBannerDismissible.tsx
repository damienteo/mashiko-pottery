'use client'

import { usePathname } from 'next/navigation'

export default function DemoBannerDismissible({ text }: { text: string }) {
  const pathname = usePathname()

  // /fair-map renders a unified non-dismissible banner that merges both notices.
  if (/\/fair-map(\/|$)/.test(pathname ?? '')) return null
  return (
    <div
      role="note"
      className="bg-stone-100 dark:bg-[#201d1a] text-stone-700 dark:text-stone-300 text-xs sm:text-sm py-1.5 px-3 sm:px-4 border-b border-stone-200 dark:border-stone-800"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
        <p className="flex-1 flex items-center justify-center gap-2 font-medium tracking-wide text-center leading-snug">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full bg-[#9A4D2A] dark:bg-[#d47b52] shrink-0"
            aria-hidden="true"
          />
          <span>{text}</span>
        </p>
      </div>
    </div>
  )
}
