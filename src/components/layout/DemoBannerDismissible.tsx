'use client'

import { useEffect, useState } from 'react'

const STORAGE_KEY = 'mashiko-demo-banner-dismissed'

export default function DemoBannerDismissible({ text }: { text: string }) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') {
        setDismissed(true)
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [])

  if (dismissed) return null

  const handleDismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div
      role="note"
      className="bg-stone-100 dark:bg-[#201d1a] text-stone-700 dark:text-stone-300 text-xs sm:text-sm py-1.5 px-3 sm:px-4 border-b border-stone-200 dark:border-stone-800"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <p className="flex-1 flex items-start sm:items-center justify-center gap-2 font-medium tracking-wide text-center leading-snug">
          <span
            className="inline-block h-1.5 w-1.5 mt-1.5 sm:mt-0 rounded-full bg-[#9A4D2A] dark:bg-[#d47b52] shrink-0"
            aria-hidden="true"
          />
          <span>{text}</span>
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss notice"
          className="inline-flex items-center justify-center min-w-8 min-h-8 -my-1 -mr-1 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-stone-900 dark:focus:ring-stone-300"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
