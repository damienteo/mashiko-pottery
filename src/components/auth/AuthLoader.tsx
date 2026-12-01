'use client'

import { useEffect, useRef } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { fetchSupabaseUser, selectCurrentUser } from '@/store/user/authSlice'
import { fetchUserProfile } from '@/store/user/userSlice'
import { fetchCart, mergeCart } from '@/store/cartSlice'
import { loadCartFromStorage } from '@/store/localStorage'
import { isSessionRequiredPath, localeFromPathname } from '@/lib/i18n/path'
import type { CartItem } from '@/types/cart'

function hasSupabaseAuthCookie(): boolean {
  if (typeof document === 'undefined') return false
  return /(?:^|;\s*)sb-[^=]+=/.test(document.cookie)
}

function shouldHydrateSession(): boolean {
  if (typeof window === 'undefined') return false
  return (
    hasSupabaseAuthCookie() || isSessionRequiredPath(window.location.pathname)
  )
}

export default function AuthLoader() {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectCurrentUser)
  const tried = useRef(false)
  const syncedUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!user && !tried.current && shouldHydrateSession()) {
      dispatch(fetchSupabaseUser()).then(() => {
        tried.current = true
      })
    }
  }, [dispatch, user])

  // Fetch user profile and sync server cart once user is loaded
  useEffect(() => {
    if (!user) {
      syncedUserIdRef.current = null
      return
    }

    if (syncedUserIdRef.current === user.id) return
    syncedUserIdRef.current = user.id

    dispatch(fetchUserProfile())

    const locale =
      typeof window !== 'undefined'
        ? (localeFromPathname(window.location.pathname) ?? undefined)
        : undefined
    const guestItems = loadCartFromStorage() as CartItem[]
    if (guestItems.length > 0) {
      void dispatch(mergeCart({ items: guestItems, locale }))
    } else {
      void dispatch(fetchCart(locale))
    }
  }, [dispatch, user])

  // Subscribe to auth state changes
  // This will ensure the user state across tabs is updated on login/logout
  useEffect(() => {
    if (!shouldHydrateSession()) return
    let active = true
    let unsubscribe: (() => void) | undefined
    void import('@/lib/supabase/client').then(({ supabase }) => {
      if (!active) return
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(() => {
        dispatch(fetchSupabaseUser())
      })
      unsubscribe = () => subscription.unsubscribe()
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [dispatch])

  return null
}
