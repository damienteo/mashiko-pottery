import { whereJsonLocaleContains } from '@/lib/catalog/jsonLocale'

describe('whereJsonLocaleContains', () => {
  it('matches style text in en, ja, and zh', () => {
    expect(whereJsonLocaleContains('style', 'oribe')).toEqual({
      OR: [
        { style: { path: ['en'], string_contains: 'oribe' } },
        { style: { path: ['ja'], string_contains: 'oribe' } },
        { style: { path: ['zh'], string_contains: 'oribe' } },
      ],
    })
  })

  it('supports optional case-insensitive mode for title filtering', () => {
    expect(
      whereJsonLocaleContains('title', 'Bowl', { mode: 'insensitive' })
    ).toEqual({
      OR: [
        {
          title: { path: ['en'], string_contains: 'Bowl', mode: 'insensitive' },
        },
        {
          title: { path: ['ja'], string_contains: 'Bowl', mode: 'insensitive' },
        },
        {
          title: { path: ['zh'], string_contains: 'Bowl', mode: 'insensitive' },
        },
      ],
    })
  })
})
