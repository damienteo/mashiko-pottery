import type { Pagination, PotterFilters } from '@/types/common'
import type { Potter } from '@/types/potter'

export type PotterListPayload = {
  potters: Potter[]
  filters: PotterFilters
  pagination: Pagination
}

export const emptyPotterFilters = (): PotterFilters => ({
  name: null,
  style: null,
  active: null,
})

type SearchParamsLike = {
  get: (name: string) => string | null
  toString: () => string
}

export type ParsedPotterListQuery = {
  hasQuery: boolean
  page: number
  limit: number
  filters: PotterFilters
}

function num(value: string | null): number | undefined {
  if (value == null) return undefined
  const n = Number(value)
  return Number.isNaN(n) ? undefined : n
}

function bool(value: string | null): boolean | null {
  if (value === 'true' || value === '1') return true
  if (value === 'false' || value === '0') return false
  return null
}

export function parsePotterListSearchParams(
  searchParams: SearchParamsLike,
  defaults: { page: number; limit: number } = { page: 1, limit: 9 }
): ParsedPotterListQuery {
  const pageParam = num(searchParams.get('page'))
  const limitParam = num(searchParams.get('limit'))

  return {
    hasQuery: searchParams.toString().length > 0,
    page: pageParam && pageParam > 0 ? pageParam : defaults.page,
    limit: limitParam && limitParam > 0 ? limitParam : defaults.limit,
    filters: {
      name: searchParams.get('name') || null,
      style: searchParams.get('style') || null,
      active: bool(searchParams.get('active')),
    },
  }
}

export function toPotterListQueryString(args: {
  page?: number
  limit?: number
  filters?: Partial<PotterFilters>
}): string {
  const params = new URLSearchParams()
  if (typeof args.page === 'number') params.set('page', String(args.page))
  if (typeof args.limit === 'number') params.set('limit', String(args.limit))

  const f = args.filters ?? {}
  if (f.name) params.set('name', f.name)
  if (f.style) params.set('style', f.style)
  if (typeof f.active === 'boolean') params.set('active', String(f.active))
  return params.toString()
}

export function potterListResultFromApiJson(
  json: {
    potters?: Potter[]
    filters?: {
      name?: string | null
      style?: string | null
      active?: string | boolean | null
    }
    pagination?: Partial<Pagination>
  },
  args: { page?: number; limit?: number }
): PotterListPayload {
  const potters = json.potters ?? []
  const rawActive = json.filters?.active
  const active =
    typeof rawActive === 'boolean'
      ? rawActive
      : rawActive === 'true'
        ? true
        : rawActive === 'false'
          ? false
          : null

  return {
    potters,
    filters: {
      name: json.filters?.name ?? null,
      style: json.filters?.style ?? null,
      active,
    },
    pagination: {
      page: json.pagination?.page ?? args.page ?? 1,
      limit: json.pagination?.limit ?? args.limit ?? 9,
      total: json.pagination?.total ?? potters.length,
      totalPages: Math.max(1, json.pagination?.totalPages ?? 1),
    },
  }
}
