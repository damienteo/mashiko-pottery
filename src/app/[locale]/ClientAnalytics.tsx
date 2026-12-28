'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { useEffect, useState } from 'react'
import { flushQueuedGaEvents, shouldLoadAnalytics } from '@/lib/analytics'

const gaId = process.env.NEXT_PUBLIC_GA_ID

export default function ClientAnalytics() {
  const [ready, setReady] = useState(false)

  // Defer loading gtag.js until the browser is idle or the user interacts,
  // keeping third-party script evaluation out of the initial mobile TBT window.
  // Skips headless/automated browsers and non-production hosts.
  useEffect(() => {
    if (!gaId || ready || !shouldLoadAnalytics()) return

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

  // Flush any early events (view_item, view_item_list, view_cart, view_potter)
  // that fired before deferred gtag.js finished initializing.
  // Note: SPA route-change page_views are handled automatically by GA4
  // Enhanced Measurement (history.pushState) — no manual duplicate page_view.
  useEffect(() => {
    if (!gaId || !ready) return
    if (typeof window.gtag === 'function') {
      flushQueuedGaEvents()
      return
    }
    let attempts = 0
    const timer = setInterval(() => {
      attempts += 1
      if (typeof window.gtag === 'function') {
        flushQueuedGaEvents()
        clearInterval(timer)
      } else if (attempts >= 25) {
        clearInterval(timer)
      }
    }, 200)
    return () => clearInterval(timer)
  }, [ready])

  if (!gaId || !ready) return null

  return <GoogleAnalytics gaId={gaId} />
}
