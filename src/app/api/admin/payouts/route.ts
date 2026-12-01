import { NextRequest, NextResponse } from 'next/server'
import { PayoutStatus } from '@/generated/prisma/enums'
import { prisma } from '@/lib/prisma'
import { assertAdminAccess } from '@/lib/auth/assertAdminAccess'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'

const ALLOWED_PAYOUT_STATUSES = new Set<string>(Object.values(PayoutStatus))

export async function GET() {
  try {
    await assertAdminAccess()
    const payouts = await prisma.payout.findMany({
      include: {
        potter: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const payload = payouts.map((p) => ({
      id: p.id,
      potterId: p.potterId,
      potterName:
        localizedText(asLocalized(p.potter?.name), 'en') ||
        `Potter #${p.potterId}`,
      month: p.month,
      status: p.status,
      grossAmount: p.grossAmount,
      commissionRate: p.commissionRate,
      commissionAmt: p.commissionAmt,
      netAmount: p.netAmount,
      currency: p.currency,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    }))

    return NextResponse.json(payload, { status: 200 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch payouts',
      'Error fetching admin payouts:'
    )
  }
}

interface PatchPayoutBody {
  id?: unknown
  status?: unknown
}

export async function PATCH(req: NextRequest) {
  try {
    await assertAdminAccess()
    const body = await parseJsonBody<PatchPayoutBody>(req)
    const id = typeof body.id === 'number' ? body.id : Number(body.id)
    if (!Number.isInteger(id) || id <= 0) {
      return jsonErrorResponse('Valid payout ID is required', 400)
    }

    if (
      typeof body.status !== 'string' ||
      !ALLOWED_PAYOUT_STATUSES.has(body.status)
    ) {
      return jsonErrorResponse('Invalid payout status', 400)
    }

    const existing = await prisma.payout.findUnique({
      where: { id },
      select: { id: true, paidAt: true },
    })
    if (!existing) {
      return jsonErrorResponse('Payout not found', 404)
    }

    const nextStatus = body.status as PayoutStatus
    const updated = await prisma.payout.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(nextStatus === PayoutStatus.PAID && !existing.paidAt
          ? { paidAt: new Date() }
          : {}),
      },
      select: {
        id: true,
        status: true,
        paidAt: true,
      },
    })

    return NextResponse.json(
      {
        ...updated,
        paidAt: updated.paidAt ? updated.paidAt.toISOString() : null,
      },
      { status: 200 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update payout',
      'Error updating admin payout:'
    )
  }
}
