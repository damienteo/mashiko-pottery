'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  APPROX_RATES_FROM_JPY,
  DEFAULT_CURRENCY,
  isSupportedCurrency,
  type CurrencyCode,
} from '@/lib/currency'

interface CurrencyContextValue {
  currency: CurrencyCode
  rates: Record<CurrencyCode, number>
  setCurrency: (next: CurrencyCode) => void
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: DEFAULT_CURRENCY,
  rates: APPROX_RATES_FROM_JPY,
  setCurrency: () => {},
})

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY)
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(
    APPROX_RATES_FROM_JPY
  )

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

  useEffect(() => {
    if (currency === 'JPY') return
    let cancelled = false
    fetch('/api/currency')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rates?: Record<CurrencyCode, number> } | null) => {
        if (!cancelled && data?.rates) {
          setRates(data.rates)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [currency])

  const setCurrency = (next: CurrencyCode) => {
    setCurrencyState(next)
    try {
      localStorage.setItem('currency', next)
    } catch {
      // ignore storage errors
    }
  }

  return (
    <CurrencyContext.Provider value={{ currency, rates, setCurrency }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  return useContext(CurrencyContext)
}
