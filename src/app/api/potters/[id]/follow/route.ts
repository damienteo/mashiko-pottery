import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FollowBody {
  email?: unknown
  locale?: unknown
}

function followSubject(potterId: number): string {
  return `potter_follow:${potterId}`
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const potterId = Number(id)
    if (!Number.isInteger(potterId) || potterId <= 0) {
      return jsonErrorResponse('Invalid potter ID', 400)
    }

    const body = await parseJsonBody<FollowBody>(req)
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const locale = typeof body.locale === 'string' ? body.locale.trim() : 'en'

    if (!EMAIL_RE.test(email)) {
      return jsonErrorResponse('Valid email is required', 400)
    }

    const potter = await prisma.potter.findFirst({
      where: { id: potterId, isDraft: false },
      select: { id: true },
    })
    if (!potter) {
      return jsonErrorResponse('Potter not found', 404)
    }

    const subject = followSubject(potterId)
    const existing = await prisma.inquiry.findFirst({
      where: { email, subject },
      select: { id: true },
    })

    if (!existing) {
      await prisma.inquiry.create({
        data: {
          email,
          subject,
          message: `Follow potter #${potterId} (${locale})`,
        },
      })
    }

    return NextResponse.json(
      { ok: true, following: true, potterId, email },
      { status: 201 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to subscribe to potter alerts',
      'Error following potter:'
    )
  }
}
