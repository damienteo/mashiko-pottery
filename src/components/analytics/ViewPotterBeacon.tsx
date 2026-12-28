'use client'

import { useEffect } from 'react'
import { logViewPotter } from '@/lib/analytics'

export default function ViewPotterBeacon({
  id,
  name,
}: {
  id: number
  name: string
}) {
  useEffect(() => {
    logViewPotter({ id, name })
  }, [id, name])
  return null
}
