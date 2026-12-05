/**
 * @jest-environment node
 */
import crypto from 'crypto'
import { NextRequest } from 'next/server'

const mockInquiryCreate = jest.fn()
const mockInquiryFindFirst = jest.fn()

jest.mock('@/lib/prisma', () => ({
  prisma: {
    inquiry: {
      create: (...args: unknown[]) => mockInquiryCreate(...args),
      findFirst: (...args: unknown[]) => mockInquiryFindFirst(...args),
    },
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
  },
}))

jest.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
    },
  }),
}))

jest.mock('@/lib/catalog/revalidate', () => ({
  revalidateCatalog: jest.fn(),
}))

import { POST as postInquiry } from '@/app/api/inquiries/route'
import { POST as postNewsletter } from '@/app/api/newsletter/route'
import { POST as postStripeWebhook } from '@/app/api/webhooks/stripe/route'

describe('POST /api/inquiries', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('rejects invalid payloads with 400', async () => {
    const req = new NextRequest('http://localhost/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', email: 'bad', message: 'short' }),
    })
    const res = await postInquiry(req)
    expect(res.status).toBe(400)
    expect(mockInquiryCreate).not.toHaveBeenCalled()
  })

  it('persists valid guest inquiries and returns 201', async () => {
    mockInquiryCreate.mockResolvedValue({
      id: 42,
      createdAt: new Date('2026-12-01T00:00:00Z'),
    })
    const req = new NextRequest('http://localhost/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aoi Sato',
        email: 'aoi@example.com',
        topic: 'piece',
        message: 'Is this Yunomi glazed with Nuka ash?',
      }),
    })
    const res = await postInquiry(req)
    expect(res.status).toBe(201)
    expect(mockInquiryCreate).toHaveBeenCalledWith({
      data: {
        userId: null,
        email: 'aoi@example.com',
        subject: '[piece] Aoi Sato',
        message: 'Is this Yunomi glazed with Nuka ash?',
      },
      select: { id: true, createdAt: true },
    })
  })
})

describe('POST /api/newsletter', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('rejects invalid email with 400', async () => {
    const req = new NextRequest('http://localhost/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    })
    const res = await postNewsletter(req)
    expect(res.status).toBe(400)
  })

  it('persists new newsletter subscriptions', async () => {
    mockInquiryFindFirst.mockResolvedValue(null)
    mockInquiryCreate.mockResolvedValue({ id: 99 })

    const req = new NextRequest('http://localhost/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Collector@Example.com', locale: 'en' }),
    })
    const res = await postNewsletter(req)
    expect(res.status).toBe(201)
    expect(mockInquiryCreate).toHaveBeenCalledWith({
      data: {
        email: 'collector@example.com',
        subject: 'newsletter_signup',
        message: 'Newsletter subscription (en)',
      },
    })
  })
})

describe('POST /api/webhooks/stripe', () => {
  const originalSecret = process.env.STRIPE_WEBHOOK_SECRET

  afterEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = originalSecret
  })

  it('returns 503 when STRIPE_WEBHOOK_SECRET is unset', async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET
    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: '{}',
    })
    const res = await postStripeWebhook(req)
    expect(res.status).toBe(503)
  })

  it('verifies valid Stripe-Signature and returns 200', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret'
    const payload = JSON.stringify({
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_123' } },
    })
    const timestamp = Math.floor(Date.now() / 1000)
    const sig = crypto
      .createHmac('sha256', 'whsec_test_secret')
      .update(`${timestamp}.${payload}`, 'utf8')
      .digest('hex')

    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: { 'stripe-signature': `t=${timestamp},v1=${sig}` },
      body: payload,
    })
    const res = await postStripeWebhook(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { received: boolean; type: string }
    expect(json).toMatchObject({
      received: true,
      type: 'payment_intent.succeeded',
    })
  })
})
