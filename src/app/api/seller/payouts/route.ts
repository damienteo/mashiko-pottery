import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireSellerPotter } from '@/lib/auth/apiAuth'
import { handleApiError } from '@/lib/api/apiRoute'

export async function GET() {
  try {
    const { potter } = await requireSellerPotter()
    const payouts = await prisma.payout.findMany({
      where: { potterId: potter.id },
      orderBy: { createdAt: 'desc' },
    })

    const payload = payouts.map((p) => ({
      id: p.id,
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
      'Failed to fetch seller payouts',
      'Error fetching seller payouts:'
    )
  }
}
