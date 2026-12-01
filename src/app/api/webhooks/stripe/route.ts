import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

const MAX_TOLERANCE_SECONDS = 300

function verifyStripeSignature(
  payload: string,
  signatureHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((segment) => {
      const [key, ...rest] = segment.split('=')
      return [key?.trim(), rest.join('=').trim()]
    })
  )

  const timestamp = parts.t
  const v1 = parts.v1
  if (!timestamp || !v1) return false

  const tsNum = Number(timestamp)
  if (!Number.isFinite(tsNum)) return false
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum)
  if (ageSeconds > MAX_TOLERANCE_SECONDS) return false

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`, 'utf8')
    .digest('hex')

  const expectedBuf = Buffer.from(expected, 'hex')
  const actualBuf = Buffer.from(v1, 'hex')
  if (expectedBuf.length !== actualBuf.length) return false
  return crypto.timingSafeEqual(expectedBuf, actualBuf)
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    return jsonErrorResponse('STRIPE_WEBHOOK_SECRET is not configured', 503)
  }

  const signature = req.headers.get('stripe-signature')
  if (!signature) {
    return jsonErrorResponse('Missing Stripe-Signature header', 400)
  }

  const rawBody = await req.text()
  if (!verifyStripeSignature(rawBody, signature, secret)) {
    return jsonErrorResponse('Invalid Stripe signature', 400)
  }

  let event: { type?: string; data?: { object?: { id?: string } } }
  try {
    event = JSON.parse(rawBody) as {
      type?: string
      data?: { object?: { id?: string } }
    }
  } catch {
    return jsonErrorResponse('Invalid JSON payload', 400)
  }

  // Acknowledge supported payment_intent events; order records are reconciled
  // via orderReference metadata when live Stripe Elements checkout is active.
  return NextResponse.json(
    {
      received: true,
      type: event.type ?? 'unknown',
      paymentIntentId: event.data?.object?.id ?? null,
    },
    { status: 200 }
  )
}
