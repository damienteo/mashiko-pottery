import { asLocalized } from '@/lib/catalog/serialize'
import type { CartItem } from '@/types/cart'
import type { Locale } from '@/types/i18n'

const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'ja', 'zh']

export function parseCartLocale(raw: string | null | undefined): Locale {
  if (raw && (SUPPORTED_LOCALES as readonly string[]).includes(raw)) {
    return raw as Locale
  }
  return 'en'
}

export interface PrismaCartItemWithProduct {
  quantity: number
  product: {
    id: number
    title: unknown
    price: number | null
    stock: number | null
    photos: string[]
    mainImage: string | null
    isDraft: boolean
  }
}

export function serializeCartRows(
  rows: PrismaCartItemWithProduct[],
  locale: Locale
): CartItem[] {
  return rows
    .filter((row) => !row.product.isDraft)
    .map((row) => {
      const localized = asLocalized(row.product.title)
      const title =
        localized[locale] ||
        localized.en ||
        localized.ja ||
        localized.zh ||
        `Product #${row.product.id}`
      const image = row.product.mainImage || row.product.photos[0] || ''

      return {
        id: row.product.id,
        title,
        price: row.product.price ?? 0,
        quantity: row.quantity,
        image,
        ...(typeof row.product.stock === 'number'
          ? { stock: row.product.stock }
          : {}),
      }
    })
}

export function clampQuantityToStock(
  requested: number,
  stock: number | null | undefined
): number {
  if (!Number.isInteger(requested) || requested <= 0) {
    return 0
  }
  if (typeof stock === 'number') {
    if (stock <= 0) return 0
    return Math.min(requested, stock)
  }
  return requested
}

export interface CartMutationItemInput {
  productId: number
  quantity: number
}

export function parsePositiveInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value)
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
  }
  return null
}

export function parseCartPostBody(
  body: unknown
): CartMutationItemInput[] | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null
  }
  const record = body as Record<string, unknown>

  if (Array.isArray(record.items)) {
    if (record.items.length === 0) return []
    const parsed: CartMutationItemInput[] = []
    for (const rawItem of record.items) {
      if (
        typeof rawItem !== 'object' ||
        rawItem === null ||
        Array.isArray(rawItem)
      ) {
        return null
      }
      const item = rawItem as Record<string, unknown>
      const productId = parsePositiveInt(item.productId ?? item.id)
      const quantity = parsePositiveInt(item.quantity ?? 1)
      if (!productId || !quantity) return null
      parsed.push({ productId, quantity })
    }
    return parsed
  }

  const productId = parsePositiveInt(record.productId ?? record.id)
  const quantity =
    record.quantity === undefined ? 1 : parsePositiveInt(record.quantity)
  if (!productId || !quantity) return null
  return [{ productId, quantity }]
}

export function parseCartPatchBody(
  body: unknown
): { productId: number; quantity: number } | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null
  }
  const record = body as Record<string, unknown>
  const productId = parsePositiveInt(record.productId ?? record.id)
  const quantity = record.quantity
  if (
    !productId ||
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity)
  ) {
    return null
  }
  return { productId, quantity }
}
