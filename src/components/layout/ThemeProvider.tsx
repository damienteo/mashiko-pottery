'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export const THEME_STORAGE_KEY = 'theme'

// In-memory fallback used only when localStorage.setItem throws (e.g. restricted storage).
let memoryTheme: 'dark' | 'light' | null = null

function getStoredTheme(): 'dark' | 'light' | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') {
      return saved
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return memoryTheme
}

export function resolveIsDark(): boolean {
  const saved = getStoredTheme()
  if (saved === 'dark') return true
  if (saved === 'light') return false
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  return false
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

interface ThemeContextValue {
  isDark: boolean
  hasMounted: boolean
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  hasMounted: false,
  toggleTheme: () => {},
})

export function ThemeProvider({
  locale,
  children,
}: {
  locale: string
  children: ReactNode
}) {
  const [isDark, setIsDark] = useState(false)
  const [hasMounted, setHasMounted] = useState(false)
  const desiredDarkRef = useRef<boolean | null>(null)

  const applyTheme = useCallback((nextDark: boolean) => {
    desiredDarkRef.current = nextDark
    document.documentElement.classList.toggle('dark', nextDark)
    setIsDark(nextDark)
  }, [])

  useIsomorphicLayoutEffect(() => {
    applyTheme(resolveIsDark())
    setHasMounted(true)
  }, [locale, applyTheme])

  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (
        desiredDarkRef.current !== null &&
        document.documentElement.classList.contains('dark') !==
          desiredDarkRef.current
      ) {
        document.documentElement.classList.toggle(
          'dark',
          desiredDarkRef.current
        )
      }
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        memoryTheme = null
        applyTheme(resolveIsDark())
      }
    }
    window.addEventListener('storage', handleStorage)

    let mql: MediaQueryList | null = null
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (getStoredTheme() === null) {
        applyTheme(event.matches)
      }
    }

    if (typeof window.matchMedia === 'function') {
      mql = window.matchMedia('(prefers-color-scheme: dark)')
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleMediaChange)
      }
    }

    return () => {
      observer.disconnect()
      window.removeEventListener('storage', handleStorage)
      if (mql && typeof mql.removeEventListener === 'function') {
        mql.removeEventListener('change', handleMediaChange)
      }
    }
  }, [applyTheme])

  const toggleTheme = useCallback(() => {
    const currentDark =
      desiredDarkRef.current ??
      document.documentElement.classList.contains('dark')
    const nextDark = !currentDark
    const nextValue = nextDark ? 'dark' : 'light'
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextValue)
      memoryTheme = null
    } catch {
      memoryTheme = nextValue
    }
    applyTheme(nextDark)
  }, [applyTheme])

  return (
    <ThemeContext.Provider value={{ isDark, hasMounted, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
