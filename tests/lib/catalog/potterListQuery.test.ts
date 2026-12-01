import {
  emptyPotterFilters,
  parsePotterListSearchParams,
  potterListResultFromApiJson,
  toPotterListQueryString,
} from '@/lib/catalog/potterListQuery'

describe('potterListQuery', () => {
  it('parses search params with defaults', () => {
    const empty = parsePotterListSearchParams(new URLSearchParams())
    expect(empty).toEqual({
      hasQuery: false,
      page: 1,
      limit: 9,
      filters: emptyPotterFilters(),
    })

    const parsed = parsePotterListSearchParams(
      new URLSearchParams('page=2&limit=12&name=Koji&style=Namako&active=true')
    )
    expect(parsed).toEqual({
      hasQuery: true,
      page: 2,
      limit: 12,
      filters: { name: 'Koji', style: 'Namako', active: true },
    })
  })

  it('serializes query string omitting null values', () => {
    expect(
      toPotterListQueryString({
        page: 2,
        limit: 9,
        filters: { name: 'Koji', style: null, active: false },
      })
    ).toBe('page=2&limit=9&name=Koji&active=false')
  })

  it('normalizes API JSON payload', () => {
    const payload = potterListResultFromApiJson(
      {
        potters: [],
        filters: { name: 'Koji', style: 'Namako', active: 'true' },
        pagination: { page: 2, limit: 9, total: 12, totalPages: 2 },
      },
      { page: 1, limit: 9 }
    )
    expect(payload.filters).toEqual({
      name: 'Koji',
      style: 'Namako',
      active: true,
    })
    expect(payload.pagination).toEqual({
      page: 2,
      limit: 9,
      total: 12,
      totalPages: 2,
    })
  })
})
