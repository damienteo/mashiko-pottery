'use client'

import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import IntentLink from '@/components/ui/IntentLink'
import { buttonStyles } from '@/components/ui/Button'
import ProductCard from '@/components/products/ProductCard'
import { useToast } from '@/components/ui/Toast'
import type { Locale } from '@/types/i18n'
import type { Product } from '@/types/product'

export default function SavedPiecesSection() {
  const t = useTranslations('profile.savedPieces')
  const locale = useLocale() as Locale
  const { success } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [removingId, setRemovingId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/favorites?include=products')
      .then((res) => (res.ok ? res.json() : { products: [] }))
      .then((data: { products?: Product[] }) => {
        if (!cancelled) {
          setProducts(Array.isArray(data.products) ? data.products : [])
        }
      })
      .catch(() => {
        if (!cancelled) setProducts([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleRemove = async (productId: number) => {
    if (removingId !== null) return
    setRemovingId(productId)
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== productId))
        success(t('removed'))
      }
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <section className="mt-10 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6 sm:p-8">
      <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-5">
        {t('title')}
      </h2>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="aspect-square rounded-lg bg-stone-100 dark:bg-stone-800 animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-8 space-y-4">
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t('empty')}
          </p>
          <IntentLink
            href={`/${locale}/products`}
            className={buttonStyles({ variant: 'secondary' })}
          >
            {t('browseCta')}
          </IntentLink>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="flex flex-col">
              <ProductCard product={product} locale={locale} />
              <button
                type="button"
                disabled={removingId === product.id}
                onClick={() => void handleRemove(product.id)}
                className="mt-2 self-start text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-red-700 dark:hover:text-red-400 transition-colors cursor-pointer disabled:opacity-50"
              >
                {t('remove')}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
