import { prisma } from '@/lib/prisma'
import { getBaseUrl } from '@/lib/seo/alternates'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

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
    process.env.EMAIL_FROM || 'Mashiko Concept Demo <demo@mashiko-pottery.com>'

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
    // eslint-disable-next-line no-console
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
  const safeOrder = escapeHtml(params.orderNumber)
  await sendTransactionalEmail({
    to: params.to,
    subject: `[Demo] Simulated Order Confirmed – ${params.orderNumber} | Mashiko Concept Demo`,
    html: `<p>Thank you for your order <strong>${safeOrder}</strong>.</p><p>Total: ￥${params.totalYen.toLocaleString('en-US')}</p><p>We will notify you once your handmade pottery ships from Mashiko.</p>`,
  })
}

export async function sendOrderShippedEmail(params: {
  to: string
  orderNumber: string
  trackingNumber?: string | null
}): Promise<void> {
  if (!params.to) return
  const safeOrder = escapeHtml(params.orderNumber)
  const trackingLine = params.trackingNumber
    ? `<p>Tracking number: <strong>${escapeHtml(params.trackingNumber)}</strong></p>`
    : ''
  await sendTransactionalEmail({
    to: params.to,
    subject: `[Demo] Simulated Order ${params.orderNumber} Shipped | Mashiko Concept Demo`,
    html: `<p>Your order <strong>${safeOrder}</strong> is on its way from Mashiko.</p>${trackingLine}`,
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

  const productUrl = `${getBaseUrl()}/en/products/${params.productId}`
  const safeTitle = escapeHtml(params.productTitle)

  let sentCount = 0
  for (const email of uniqueEmails) {
    const res = await sendTransactionalEmail({
      to: email,
      subject: `[Demo] Sample Work Added: ${params.productTitle} | Mashiko Concept Demo`,
      html: `<p>A new piece <strong>${safeTitle}</strong> has just been added.</p><p><a href="${productUrl}">View piece →</a></p>`,
    })
    if (res.sent) sentCount += 1
  }
  return sentCount
}
