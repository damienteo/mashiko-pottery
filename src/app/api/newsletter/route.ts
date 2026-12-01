import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface NewsletterBody {
  email?: unknown
  locale?: unknown
}

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody<NewsletterBody>(req)
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const locale = typeof body.locale === 'string' ? body.locale.trim() : 'ja'

    if (!EMAIL_RE.test(email)) {
      return jsonErrorResponse('Valid email is required', 400)
    }

    const existing = await prisma.inquiry.findFirst({
      where: {
        email,
        subject: 'newsletter_signup',
      },
      select: { id: true },
    })

    if (!existing) {
      await prisma.inquiry.create({
        data: {
          email,
          subject: 'newsletter_signup',
          message: `Newsletter subscription (${locale})`,
        },
      })
    }

    return NextResponse.json({ ok: true, email }, { status: 201 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to subscribe to newsletter',
      'Error subscribing to newsletter:'
    )
  }
}
