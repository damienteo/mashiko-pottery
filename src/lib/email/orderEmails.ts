import { prisma } from '@/lib/prisma'

interface SendEmailParams {
  to: string
  subject: string
  html: string
}

/**
 * Sends a transactional email via Resend when `RESEND_API_KEY` is configured.
 * Silently no-ops in demo/local environments without email credentials.
 */
export async function sendTransactionalEmail({
  to,
  subject,
  html,
}: SendEmailParams): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey || !to) {
    return { sent: false }
  }

  const from =
    process.env.EMAIL_FROM || 'Mashiko Pottery <orders@mashiko-pottery.com>'

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    })
    return { sent: res.ok }
  } catch (err) {
    console.error('Transactional email failed:', err)
    return { sent: false }
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string
  orderNumber: string
  totalYen: number
}): Promise<void> {
  if (!params.to) return
  await sendTransactionalEmail({
    to: params.to,
    subject: `Order Confirmed – ${params.orderNumber} | Mashiko Pottery`,
    html: `<p>Thank you for your order <strong>${params.orderNumber}</strong>.</p><p>Total: ￥${params.totalYen.toLocaleString('en-US')}</p><p>We will notify you once your handmade pottery ships from Mashiko.</p>`,
  })
}

export async function sendOrderShippedEmail(params: {
  to: string
  orderNumber: string
  trackingNumber?: string | null
}): Promise<void> {
  if (!params.to) return
  const trackingLine = params.trackingNumber
    ? `<p>Tracking number: <strong>${params.trackingNumber}</strong></p>`
    : ''
  await sendTransactionalEmail({
    to: params.to,
    subject: `Your Mashiko Pottery Order ${params.orderNumber} Has Shipped`,
    html: `<p>Your order <strong>${params.orderNumber}</strong> is on its way from Mashiko.</p>${trackingLine}`,
  })
}

export async function notifyPotterFollowers(params: {
  potterId: number
  productId: number
  productTitle: string
}): Promise<number> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return 0

  const followers = await prisma.inquiry.findMany({
    where: { subject: `potter_follow:${params.potterId}` },
    select: { email: true },
  })
  const uniqueEmails = [...new Set(followers.map((f) => f.email))]
  if (uniqueEmails.length === 0) return 0

  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL?.replace(/\.+$/, '').replace(/\/+$/, '') ||
    'https://www.mashiko-pottery.com'
  const productUrl = `${baseUrl}/en/products/${params.productId}`

  let sentCount = 0
  for (const email of uniqueEmails) {
    const res = await sendTransactionalEmail({
      to: email,
      subject: `New Work Available: ${params.productTitle} | Mashiko Pottery`,
      html: `<p>A new piece <strong>${params.productTitle}</strong> has just been added.</p><p><a href="${productUrl}">View piece →</a></p>`,
    })
    if (res.sent) sentCount += 1
  }
  return sentCount
}
