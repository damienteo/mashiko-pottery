import {
  potterListResultFromApiJson,
  toPotterListQueryString,
  type PotterListPayload,
} from '@/lib/catalog/potterListQuery'
import type { PotterFilters } from '@/types/common'

export async function fetchPotterListFromApi(args: {
  page: number
  limit: number
  filters: Partial<PotterFilters>
}): Promise<PotterListPayload> {
  const qs = toPotterListQueryString(args)
  const sep = qs ? '&' : ''
  const res = await fetch(`/api/potters?${qs}${sep}includeProducts=false`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: '' }))
    throw new Error(
      typeof err.message === 'string' && err.message
        ? err.message
        : 'Failed to fetch potters'
    )
  }
  const json = await res.json()
  return potterListResultFromApiJson(json, args)
}
