import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

interface ValidatePromoBody {
  code?: unknown
  subtotal?: unknown
}

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody<ValidatePromoBody>(req)
    const code =
      typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
    const subtotal =
      typeof body.subtotal === 'number' && Number.isFinite(body.subtotal)
        ? Math.max(0, body.subtotal)
        : 0

    if (!code) {
      return jsonErrorResponse('Promo code is required', 400)
    }

    const promo = await prisma.promoCode.findUnique({
      where: { code },
    })

    const now = new Date()
    if (
      !promo ||
      !promo.active ||
      promo.isDraft ||
      (promo.startsAt && promo.startsAt > now) ||
      (promo.expiresAt && promo.expiresAt < now) ||
      (typeof promo.usageLimit === 'number' &&
        promo.usedCount >= promo.usageLimit)
    ) {
      return jsonErrorResponse('Invalid or expired promo code', 404)
    }

    const rawDiscount = promo.isPercent
      ? Math.round((subtotal * promo.discount) / 100)
      : Math.round(promo.discount)
    const discountAmount = Math.min(subtotal, Math.max(0, rawDiscount))

    return NextResponse.json(
      {
        valid: true,
        code: promo.code,
        discount: promo.discount,
        isPercent: promo.isPercent,
        discountAmount,
      },
      { status: 200 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to validate promo code',
      'Error validating promo code:'
    )
  }
}
