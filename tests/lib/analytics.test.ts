/**
 * @jest-environment jsdom
 */
import {
  EVENT_ADD_PAYMENT_INFO,
  EVENT_ADD_TO_CART,
  EVENT_BEGIN_CHECKOUT,
  EVENT_PURCHASE,
  EVENT_REMOVE_FROM_CART,
  EVENT_SEARCH,
  EVENT_SELECT_ITEM,
  EVENT_VIEW_CART,
  EVENT_VIEW_ITEM,
  EVENT_VIEW_ITEM_LIST,
  logAddPaymentInfo,
  logAddToCart,
  logBeginCheckout,
  logPurchase,
  logRemoveFromCart,
  logSearch,
  logSelectItem,
  logViewCart,
  logViewItem,
  logViewItemList,
} from '@/lib/analytics'

describe('GA4 analytics helpers', () => {
  const gtagMock = jest.fn()

  beforeEach(() => {
    gtagMock.mockClear()
    window.gtag = gtagMock
  })

  afterEach(() => {
    delete window.gtag
  })

  it('is a safe no-op when window.gtag is unavailable', () => {
    delete window.gtag
    expect(() =>
      logViewItem({ id: 1, title: 'Vase', price: 5000 })
    ).not.toThrow()
    expect(gtagMock).not.toHaveBeenCalled()
  })

  it('logs view_item_list, select_item, and search events', () => {
    logViewItemList('products_catalog', [
      { id: 10, title: 'Cup', price: 3200, category: 'cup' },
    ])
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_VIEW_ITEM_LIST, {
      item_list_name: 'products_catalog',
      items: [
        {
          item_id: '10',
          item_name: 'Cup',
          item_brand: 'Mashiko Pottery',
          item_category: 'cup',
          price: 3200,
        },
      ],
    })

    logSelectItem('catalog', { id: 10, title: 'Cup', price: 3200 })
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_SELECT_ITEM, {
      item_list_name: 'catalog',
      items: [
        {
          item_id: '10',
          item_name: 'Cup',
          item_brand: 'Mashiko Pottery',
          price: 3200,
        },
      ],
    })

    logSearch('  namako  ')
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_SEARCH, {
      search_term: 'namako',
    })
  })

  it('logs view_item, add_to_cart, and remove_from_cart with JPY currency and value', () => {
    logViewItem({ id: 42, title: 'Bowl', price: 8800, category: 'bowl' })
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_VIEW_ITEM, {
      currency: 'JPY',
      value: 8800,
      items: [
        {
          item_id: '42',
          item_name: 'Bowl',
          item_brand: 'Mashiko Pottery',
          item_category: 'bowl',
          price: 8800,
        },
      ],
    })

    logAddToCart({ id: 42, title: 'Bowl', price: 8800 }, 2)
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_ADD_TO_CART, {
      currency: 'JPY',
      value: 17600,
      items: [
        {
          item_id: '42',
          item_name: 'Bowl',
          item_brand: 'Mashiko Pottery',
          price: 8800,
          quantity: 2,
        },
      ],
    })

    logRemoveFromCart({ id: 42, title: 'Bowl', price: 8800 }, 1)
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_REMOVE_FROM_CART, {
      currency: 'JPY',
      value: 8800,
      items: [
        {
          item_id: '42',
          item_name: 'Bowl',
          item_brand: 'Mashiko Pottery',
          price: 8800,
          quantity: 1,
        },
      ],
    })
  })

  it('logs view_cart, begin_checkout, add_payment_info, and purchase', () => {
    const items = [{ id: 7, title: 'Teapot', price: 12000, quantity: 1 }]

    logViewCart(items, 12000)
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_VIEW_CART, {
      currency: 'JPY',
      value: 12000,
      items: [
        {
          item_id: '7',
          item_name: 'Teapot',
          item_brand: 'Mashiko Pottery',
          price: 12000,
          quantity: 1,
        },
      ],
    })

    logBeginCheckout(items, 12000)
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_BEGIN_CHECKOUT, {
      currency: 'JPY',
      value: 12000,
      items: [
        {
          item_id: '7',
          item_name: 'Teapot',
          item_brand: 'Mashiko Pottery',
          price: 12000,
          quantity: 1,
        },
      ],
    })

    logAddPaymentInfo(items, 12000, 'stripe_card')
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_ADD_PAYMENT_INFO, {
      currency: 'JPY',
      value: 12000,
      payment_type: 'stripe_card',
      items: [
        {
          item_id: '7',
          item_name: 'Teapot',
          item_brand: 'Mashiko Pottery',
          price: 12000,
          quantity: 1,
        },
      ],
    })

    logPurchase({
      id: 'ORD-2026-001',
      total: 12800,
      shipping: 800,
      items,
    })
    expect(gtagMock).toHaveBeenCalledWith('event', EVENT_PURCHASE, {
      transaction_id: 'ORD-2026-001',
      value: 12800,
      shipping: 800,
      currency: 'JPY',
      items: [
        {
          item_id: '7',
          item_name: 'Teapot',
          item_brand: 'Mashiko Pottery',
          price: 12000,
          quantity: 1,
        },
      ],
    })
  })
})
