import {
  clampQuantityToStock,
  parseCartLocale,
  parseCartPatchBody,
  parseCartPostBody,
  parsePositiveInt,
  serializeCartRows,
} from '@/lib/cart/cartValidation'

describe('cartValidation', () => {
  it('parses supported locales and falls back to en', () => {
    expect(parseCartLocale('ja')).toBe('ja')
    expect(parseCartLocale('zh')).toBe('zh')
    expect(parseCartLocale('fr')).toBe('en')
    expect(parseCartLocale(null)).toBe('en')
  })

  it('serializes cart rows with localized title, image fallback, and skips drafts', () => {
    const items = serializeCartRows(
      [
        {
          quantity: 2,
          product: {
            id: 10,
            title: { en: 'Tea Bowl', ja: '茶碗', zh: '茶碗' },
            price: 4200,
            stock: 5,
            photos: ['/fallback.jpg'],
            mainImage: '/main.jpg',
            isDraft: false,
          },
        },
        {
          quantity: 1,
          product: {
            id: 11,
            title: { en: 'Draft Bowl' },
            price: 3000,
            stock: 2,
            photos: [],
            mainImage: null,
            isDraft: true,
          },
        },
      ],
      'ja'
    )

    expect(items).toEqual([
      {
        id: 10,
        title: '茶碗',
        price: 4200,
        quantity: 2,
        image: '/main.jpg',
        stock: 5,
      },
    ])
  })

  it('clamps requested quantities against positive stock', () => {
    expect(clampQuantityToStock(5, 3)).toBe(3)
    expect(clampQuantityToStock(2, 0)).toBe(0)
    expect(clampQuantityToStock(4, null)).toBe(4)
    expect(clampQuantityToStock(0, 5)).toBe(0)
  })

  it('parses single and batch POST payloads', () => {
    expect(parseCartPostBody({ productId: 5, quantity: 2 })).toEqual([
      { productId: 5, quantity: 2 },
    ])
    expect(
      parseCartPostBody({
        items: [{ id: 1, quantity: 2 }, { productId: 3 }],
      })
    ).toEqual([
      { productId: 1, quantity: 2 },
      { productId: 3, quantity: 1 },
    ])
    expect(parseCartPostBody({ productId: -1 })).toBeNull()
    expect(parseCartPostBody([])).toBeNull()
  })

  it('parses PATCH payloads allowing zero or negative quantities for removal', () => {
    expect(parseCartPatchBody({ productId: 7, quantity: 0 })).toEqual({
      productId: 7,
      quantity: 0,
    })
    expect(parseCartPatchBody({ productId: 7, quantity: 1.5 })).toBeNull()
    expect(parsePositiveInt('42')).toBe(42)
    expect(parsePositiveInt('0')).toBeNull()
  })
})
