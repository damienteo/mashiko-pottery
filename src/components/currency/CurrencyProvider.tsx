'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_CURRENCY,
  isSupportedCurrency,
  type CurrencyCode,
} from '@/lib/currency'

interface CurrencyContextValue {
  currency: CurrencyCode
  setCurrency: (next: CurrencyCode) => void
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: DEFAULT_CURRENCY,
  setCurrency: () => {},
})

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('currency')
      if (isSupportedCurrency(saved)) {
        setCurrencyState(saved)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const setCurrency = (next: CurrencyCode) => {
    setCurrencyState(next)
    try {
      localStorage.setItem('currency', next)
    } catch {
      // ignore storage errors
    }
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  return useContext(CurrencyContext)
}
