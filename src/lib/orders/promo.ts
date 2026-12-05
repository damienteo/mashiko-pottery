export interface PromoRecord {
  id: number
  code: string
  discount: number
  isPercent: boolean
  usageLimit: number | null
  usedCount: number
  startsAt: Date | null
  expiresAt: Date | null
  active: boolean
  isDraft: boolean
}

export function isPromoValidNow(
  promo: PromoRecord | null | undefined,
  now = new Date()
): promo is PromoRecord {
  if (!promo || !promo.active || promo.isDraft) return false
  if (promo.startsAt && promo.startsAt > now) return false
  if (promo.expiresAt && promo.expiresAt < now) return false
  if (
    typeof promo.usageLimit === 'number' &&
    promo.usedCount >= promo.usageLimit
  ) {
    return false
  }
  return true
}

export function computePromoDiscount(
  promo: Pick<PromoRecord, 'discount' | 'isPercent'>,
  subtotal: number
): number {
  const safeSubtotal = Math.max(0, subtotal)
  const rawDiscount = promo.isPercent
    ? Math.round((safeSubtotal * promo.discount) / 100)
    : Math.round(promo.discount)
  return Math.min(safeSubtotal, Math.max(0, rawDiscount))
}
