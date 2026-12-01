import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_TOPICS = new Set(['piece', 'order', 'wholesale', 'other'])

interface InquiryBody {
  name?: unknown
  email?: unknown
  topic?: unknown
  message?: unknown
}

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody<InquiryBody>(req)
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim() : ''
    const rawTopic =
      typeof body.topic === 'string' ? body.topic.trim() : 'other'
    const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'other'
    const message = typeof body.message === 'string' ? body.message.trim() : ''

    if (!name) {
      return jsonErrorResponse('Name is required', 400)
    }
    if (!EMAIL_RE.test(email)) {
      return jsonErrorResponse('Valid email is required', 400)
    }
    if (message.length < 10) {
      return jsonErrorResponse('Message must be at least 10 characters', 400)
    }

    let userId: string | null = null
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const existingUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true },
        })
        if (existingUser) userId = existingUser.id
      }
    } catch {
      // Guest inquiry — ignore session lookup errors
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        userId,
        email,
        subject: `[${topic}] ${name}`.slice(0, 200),
        message,
      },
      select: { id: true, createdAt: true },
    })

    return NextResponse.json(inquiry, { status: 201 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to submit inquiry',
      'Error creating inquiry:'
    )
  }
}
