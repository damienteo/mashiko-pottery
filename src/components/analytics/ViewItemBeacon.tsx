'use client'

import { useEffect } from 'react'
import { logViewItem } from '@/lib/analytics'

export default function ViewItemBeacon({
  id,
  title,
  price,
  category,
}: {
  id: number
  title: string
  price: number
  category?: string | null
}) {
  useEffect(() => {
    logViewItem({ id, title, price, category })
  }, [id, title, price, category])
  return null
}
