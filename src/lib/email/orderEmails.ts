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
