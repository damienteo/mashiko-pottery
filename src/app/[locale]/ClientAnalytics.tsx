'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const gaId = process.env.NEXT_PUBLIC_GA_ID

export default function ClientAnalytics() {
  const path = usePathname()
  const params = useSearchParams()
  const isFirstRender = useRef(true)
  const [ready, setReady] = useState(false)

  // Defer loading gtag.js until the browser is idle or the user interacts,
  // keeping third-party script evaluation out of the initial mobile TBT window.
  useEffect(() => {
    if (!gaId || ready) return

    let cancelled = false
    const enable = () => {
      if (!cancelled) setReady(true)
    }

    const interactionEvents = ['pointerdown', 'keydown', 'scroll'] as const
    for (const event of interactionEvents) {
      window.addEventListener(event, enable, { once: true, passive: true })
    }

    let idleId: number | undefined
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(enable, { timeout: 2500 })
    } else {
      timeoutId = setTimeout(enable, 2000)
    }

    return () => {
      cancelled = true
      for (const event of interactionEvents) {
        window.removeEventListener(event, enable)
      }
      if (
        idleId !== undefined &&
        typeof window.cancelIdleCallback === 'function'
      ) {
        window.cancelIdleCallback(idleId)
      }
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }, [ready])

  useEffect(() => {
    if (!gaId || !ready) return
    // GoogleAnalytics already records the initial page_view on mount.
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const query = params?.toString() ?? ''
    const pagePath = path + (query ? `?${query}` : '')
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'page_view', {
        page_path: pagePath,
        page_location: window.location.href,
      })
    }
  }, [path, params, ready])

  if (!gaId || !ready) return null

  return <GoogleAnalytics gaId={gaId} />
}
