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

export const EVENT_FAIR_MAP_SELECT_STALL = 'fair_map_select_stall'
export const EVENT_FAIR_MAP_FILTER_ZONE = 'fair_map_filter_zone'
export const EVENT_FAIR_MAP_VIEW_TOGGLE = 'fair_map_view_toggle'
export const EVENT_SELECT_LOCALE = 'select_locale'
export const EVENT_SELECT_CURRENCY = 'select_currency'
export const EVENT_TOGGLE_MEASUREMENT_UNIT = 'toggle_measurement_unit'
export const EVENT_VIEW_POTTER = 'view_potter'
export const EVENT_FOLLOW_POTTER = 'follow_potter'

const DEFAULT_CURRENCY = 'JPY'
const BRAND_NAME = 'Mashiko Pottery'
const MAX_QUEUED_EVENTS = 50
const PRODUCTION_ANALYTICS_HOSTS = new Set([
  'www.mashiko-pottery.com',
  'mashiko-pottery.com',
])

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

interface QueuedGaEvent {
  action: string
  params?: Record<string, unknown>
}

const pendingEventQueue: QueuedGaEvent[] = []

/**
 * Returns true only for real browser sessions on production hosts.
 * Excludes automated headless browsers (`navigator.webdriver`) as well as
 * localhost and Vercel preview deployments so dev/bot traffic does not
 * pollute GA4 reports.
 */
export function shouldLoadAnalytics(
  hostname?: string,
  webdriver?: boolean
): boolean {
  if (typeof window === 'undefined') return false
  const isAutomated =
    typeof webdriver === 'boolean' ? webdriver : Boolean(navigator.webdriver)
  if (isAutomated) return false
  const host = (hostname ?? window.location.hostname).toLowerCase()
  return PRODUCTION_ANALYTICS_HOSTS.has(host)
}

/**
 * Flush any GA4 events queued before `gtag.js` finished initializing.
 */
export function flushQueuedGaEvents(): number {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return 0
  }
  let flushed = 0
  while (pendingEventQueue.length > 0) {
    const next = pendingEventQueue.shift()
    if (!next) break
    window.gtag('event', next.action, next.params)
    flushed += 1
  }
  return flushed
}

/**
 * Clear buffered events (used for test isolation).
 */
export function clearQueuedGaEvents(): void {
  pendingEventQueue.length = 0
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
 * Generic GA4 event sender. Buffers events fired before deferred `gtag.js`
 * finishes loading so cold-load `view_item` / `view_item_list` / `view_cart`
 * events are not dropped.
 */
export const gaEvent = (action: string, params?: Record<string, unknown>) => {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') {
    window.gtag('event', action, params)
    return
  }
  if (pendingEventQueue.length < MAX_QUEUED_EVENTS) {
    pendingEventQueue.push({ action, params })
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

/**
 * Log selecting a potter stall on the Fair Map.
 */
export const logFairMapSelectStall = (stall: {
  potterId: number
  potterName: string
  zoneKey: string
}) => {
  gaEvent(EVENT_FAIR_MAP_SELECT_STALL, {
    potter_id: String(stall.potterId),
    potter_name: stall.potterName,
    zone_key: stall.zoneKey,
  })
}

/**
 * Log filtering the Fair Map by zone.
 */
export const logFairMapFilterZone = (zoneKey: string) => {
  gaEvent(EVENT_FAIR_MAP_FILTER_ZONE, { zone_key: zoneKey })
}

/**
 * Log toggling between Fair Map and Zone List views.
 */
export const logFairMapViewToggle = (viewMode: 'map' | 'list') => {
  gaEvent(EVENT_FAIR_MAP_VIEW_TOGGLE, { view_mode: viewMode })
}

/**
 * Log switching UI locale (`en` / `ja` / `zh`).
 */
export const logSelectLocale = (fromLocale: string, toLocale: string) => {
  if (fromLocale === toLocale) return
  gaEvent(EVENT_SELECT_LOCALE, {
    from_locale: fromLocale,
    to_locale: toLocale,
  })
}

/**
 * Log switching display currency (`JPY` / `USD` / `EUR` / `CNY`).
 */
export const logSelectCurrency = (currency: string) => {
  gaEvent(EVENT_SELECT_CURRENCY, { currency })
}

/**
 * Log toggling PDP measurement units (`metric` / `imperial`).
 */
export const logToggleMeasurementUnit = (unit: 'metric' | 'imperial') => {
  gaEvent(EVENT_TOGGLE_MEASUREMENT_UNIT, { unit })
}

/**
 * Log viewing a sample potter studio page.
 */
export const logViewPotter = (potter: { id: number; name: string }) => {
  gaEvent(EVENT_VIEW_POTTER, {
    potter_id: String(potter.id),
    potter_name: potter.name,
  })
}

/**
 * Log submitting a potter demo follow alert.
 */
export const logFollowPotter = (potter: { id: number; name: string }) => {
  gaEvent(EVENT_FOLLOW_POTTER, {
    potter_id: String(potter.id),
    potter_name: potter.name,
  })
}
