import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireSellerPotter } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { formatOrderNumber } from '@/lib/orders/checkoutValidation'
import { sendOrderShippedEmail } from '@/lib/email/orderEmails'

const ALLOWED_STATUSES = ['Processing', 'Packed', 'Shipped'] as const

interface UpdateSellerOrderBody {
  status?: unknown
  trackingNumber?: unknown
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { potter } = await requireSellerPotter()
    const { id } = await context.params
    const orderId = Number(id)
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return jsonErrorResponse('Invalid order ID', 400)
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        items: { some: { product: { potterId: potter.id } } },
      },
      include: { user: { select: { email: true } } },
    })

    if (!order) {
      return jsonErrorResponse('Order not found', 404)
    }

    const body = await parseJsonBody<UpdateSellerOrderBody>(req)
    const nextStatus =
      typeof body.status === 'string' &&
      ALLOWED_STATUSES.includes(
        body.status as (typeof ALLOWED_STATUSES)[number]
      )
        ? body.status
        : order.status

    const nextTracking =
      typeof body.trackingNumber === 'string'
        ? body.trackingNumber.trim().slice(0, 120) || null
        : order.trackingNumber

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        trackingNumber: nextTracking,
      },
      select: { id: true, status: true, trackingNumber: true },
    })

    if (
      nextStatus === 'Shipped' &&
      order.status !== 'Shipped' &&
      order.user?.email
    ) {
      void sendOrderShippedEmail({
        to: order.user.email,
        orderNumber: formatOrderNumber(updated.id),
        trackingNumber: updated.trackingNumber,
      })
    }

    return NextResponse.json(updated, { status: 200 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update order fulfillment',
      'Error updating seller order:'
    )
  }
}
