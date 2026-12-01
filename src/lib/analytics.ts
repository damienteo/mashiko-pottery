export const EVENT_VIEW_ITEM_LIST = 'view_item_list'
export const EVENT_SELECT_ITEM = 'select_item'
export const EVENT_SEARCH = 'search'
export const EVENT_VIEW_ITEM = 'view_item'
export const EVENT_ADD_TO_CART = 'add_to_cart'
export const EVENT_REMOVE_FROM_CART = 'remove_from_cart'
export const EVENT_VIEW_CART = 'view_cart'
export const EVENT_BEGIN_CHECKOUT = 'begin_checkout'
export const EVENT_ADD_PAYMENT_INFO = 'add_payment_info'
export const EVENT_PURCHASE = 'purchase'

const DEFAULT_CURRENCY = 'JPY'
const BRAND_NAME = 'Mashiko Pottery'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export interface AnalyticsItemInput {
  id: number | string
  title?: string
  price: number
  quantity?: number
  category?: string | null
}

function toGaItem(item: AnalyticsItemInput) {
  return {
    item_id: String(item.id),
    ...(item.title ? { item_name: item.title } : {}),
    item_brand: BRAND_NAME,
    ...(item.category ? { item_category: item.category } : {}),
    price: item.price,
    ...(typeof item.quantity === 'number' ? { quantity: item.quantity } : {}),
  }
}

function sumItemValue(items: AnalyticsItemInput[]): number {
  return items.reduce((sum, item) => sum + item.price * (item.quantity ?? 1), 0)
}

/**
 * Generic GA4 event sender.
 */
export const gaEvent = (action: string, params?: Record<string, unknown>) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', action, params)
  }
}

/**
 * Log a product list impression (`view_item_list`).
 */
export const logViewItemList = (
  listName: string,
  items: AnalyticsItemInput[]
) => {
  if (items.length === 0) return
  gaEvent(EVENT_VIEW_ITEM_LIST, {
    item_list_name: listName,
    items: items.slice(0, 20).map(toGaItem),
  })
}

/**
 * Log a product card click (`select_item`).
 */
export const logSelectItem = (listName: string, item: AnalyticsItemInput) => {
  gaEvent(EVENT_SELECT_ITEM, {
    item_list_name: listName,
    items: [toGaItem(item)],
  })
}

/**
 * Log a catalog search (`search`).
 */
export const logSearch = (searchTerm: string) => {
  const trimmed = searchTerm.trim()
  if (!trimmed) return
  gaEvent(EVENT_SEARCH, { search_term: trimmed })
}

/**
 * Log a product view (`view_item`).
 */
export const logViewItem = (product: {
  id: number
  title: string
  price: number
  category?: string | null
}) => {
  gaEvent(EVENT_VIEW_ITEM, {
    currency: DEFAULT_CURRENCY,
    value: product.price,
    items: [toGaItem(product)],
  })
}

/**
 * Log an add-to-cart action (`add_to_cart`).
 */
export const logAddToCart = (
  product: {
    id: number
    title: string
    price: number
    category?: string | null
  },
  quantity = 1
) => {
  gaEvent(EVENT_ADD_TO_CART, {
    currency: DEFAULT_CURRENCY,
    value: product.price * quantity,
    items: [toGaItem({ ...product, quantity })],
  })
}

/**
 * Log removing an item from the cart (`remove_from_cart`).
 */
export const logRemoveFromCart = (
  product: { id: number; title: string; price: number },
  quantity = 1
) => {
  gaEvent(EVENT_REMOVE_FROM_CART, {
    currency: DEFAULT_CURRENCY,
    value: product.price * quantity,
    items: [toGaItem({ ...product, quantity })],
  })
}

/**
 * Log viewing the shopping cart (`view_cart`).
 */
export const logViewCart = (items: AnalyticsItemInput[], total?: number) => {
  if (items.length === 0) return
  gaEvent(EVENT_VIEW_CART, {
    currency: DEFAULT_CURRENCY,
    value: typeof total === 'number' ? total : sumItemValue(items),
    items: items.map(toGaItem),
  })
}

/**
 * Log beginning of checkout (`begin_checkout`).
 */
export const logBeginCheckout = (
  items: AnalyticsItemInput[],
  total?: number
) => {
  if (items.length === 0) return
  gaEvent(EVENT_BEGIN_CHECKOUT, {
    currency: DEFAULT_CURRENCY,
    value: typeof total === 'number' ? total : sumItemValue(items),
    items: items.map(toGaItem),
  })
}

/**
 * Log payment method selection (`add_payment_info`).
 */
export const logAddPaymentInfo = (
  items: AnalyticsItemInput[],
  total: number,
  paymentType: string
) => {
  if (items.length === 0) return
  gaEvent(EVENT_ADD_PAYMENT_INFO, {
    currency: DEFAULT_CURRENCY,
    value: total,
    payment_type: paymentType,
    items: items.map(toGaItem),
  })
}

/**
 * Log purchase completion (`purchase`).
 */
export const logPurchase = (order: {
  id: number | string
  total: number
  shipping?: number
  items: AnalyticsItemInput[]
}) => {
  gaEvent(EVENT_PURCHASE, {
    transaction_id: String(order.id),
    value: order.total,
    ...(typeof order.shipping === 'number' ? { shipping: order.shipping } : {}),
    currency: DEFAULT_CURRENCY,
    items: order.items.map(toGaItem),
  })
}
