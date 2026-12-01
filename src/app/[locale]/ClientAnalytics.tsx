'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'

const gaId = process.env.NEXT_PUBLIC_GA_ID

export default function ClientAnalytics() {
  const path = usePathname()
  const params = useSearchParams()
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (!gaId) return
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
  }, [path, params])

  if (!gaId) return null

  return <GoogleAnalytics gaId={gaId} />
}
