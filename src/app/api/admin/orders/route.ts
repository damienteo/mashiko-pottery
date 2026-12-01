import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assertAdminAccess } from '@/lib/auth/assertAdminAccess'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { formatOrderNumber } from '@/lib/orders/checkoutValidation'
import { orderStatusOptions, type OrderStatus } from '@/constants/orderStatus'

const ALLOWED_ORDER_STATUSES = new Set<string>(orderStatusOptions)

export async function GET() {
  try {
    await assertAdminAccess()
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { firstName: true, lastName: true, email: true } },
        items: { select: { id: true, quantity: true, price: true } },
      },
      orderBy: { id: 'desc' },
    })

    const payload = orders.map((order) => ({
      id: order.id,
      orderNumber: formatOrderNumber(order.id),
      customerName:
        `${order.user.firstName} ${order.user.lastName}`.trim() ||
        order.user.email,
      customerEmail: order.user.email,
      status: order.status,
      total: order.total,
      address: order.address,
      trackingNumber: order.trackingNumber,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    }))

    return NextResponse.json(payload, { status: 200 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch admin orders',
      'Error fetching admin orders:'
    )
  }
}

interface PatchOrderBody {
  id?: unknown
  status?: unknown
  trackingNumber?: unknown
}

export async function PATCH(req: NextRequest) {
  try {
    await assertAdminAccess()
    const body = await parseJsonBody<PatchOrderBody>(req)
    const id = typeof body.id === 'number' ? body.id : Number(body.id)
    if (!Number.isInteger(id) || id <= 0) {
      return jsonErrorResponse('Valid order ID is required', 400)
    }

    const data: { status?: OrderStatus; trackingNumber?: string | null } = {}
    if (body.status !== undefined) {
      if (
        typeof body.status !== 'string' ||
        !ALLOWED_ORDER_STATUSES.has(body.status)
      ) {
        return jsonErrorResponse('Invalid order status', 400)
      }
      data.status = body.status as OrderStatus
    }

    if (body.trackingNumber !== undefined) {
      if (body.trackingNumber === null) {
        data.trackingNumber = null
      } else if (typeof body.trackingNumber === 'string') {
        const trimmed = body.trackingNumber.trim()
        data.trackingNumber = trimmed.length > 0 ? trimmed : null
      } else {
        return jsonErrorResponse('Invalid tracking number', 400)
      }
    }

    if (Object.keys(data).length === 0) {
      return jsonErrorResponse('No updates provided', 400)
    }

    const existing = await prisma.order.findUnique({
      where: { id },
      select: { id: true },
    })
    if (!existing) {
      return jsonErrorResponse('Order not found', 404)
    }

    const updated = await prisma.order.update({
      where: { id },
      data,
      select: {
        id: true,
        status: true,
        trackingNumber: true,
      },
    })

    return NextResponse.json(
      {
        ...updated,
        orderNumber: formatOrderNumber(updated.id),
      },
      { status: 200 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update order',
      'Error updating admin order:'
    )
  }
}
