import { pickSellerProductFields } from '@/lib/catalog/productMutation'

describe('pickSellerProductFields', () => {
  it('keeps editable product fields and strips sensitive ownership/system fields', () => {
    const out = pickSellerProductFields({
      id: 999,
      potterId: 42,
      createdAt: '2020-01-01',
      updatedAt: '2020-01-01',
      title: { en: 'Tea Bowl' },
      price: 8500,
      stock: 0,
      isDraft: false,
      orderItems: { deleteMany: {} },
    })

    expect(out).toEqual({
      title: { en: 'Tea Bowl' },
      price: 8500,
      stock: 0,
      isDraft: false,
    })
    expect(out.id).toBeUndefined()
    expect(out.potterId).toBeUndefined()
    expect(out.createdAt).toBeUndefined()
    expect(out.orderItems).toBeUndefined()
  })
})
