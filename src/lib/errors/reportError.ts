export interface ErrorReportContext {
  digest?: string
  route?: string
}

/**
 * Reports runtime React errors to console and an optional monitoring endpoint
 * (`NEXT_PUBLIC_ERROR_WEBHOOK_URL`) without throwing inside error boundaries.
 */
export function reportClientError(
  error: Error,
  context: ErrorReportContext = {}
): void {
  console.error('[AppError]', error.message, context)

  const endpoint = process.env.NEXT_PUBLIC_ERROR_WEBHOOK_URL
  if (!endpoint || typeof window === 'undefined') return

  try {
    const payload = JSON.stringify({
      message: error.message,
      name: error.name,
      stack: error.stack,
      digest: context.digest,
      route: context.route ?? window.location.pathname,
      timestamp: new Date().toISOString(),
    })

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, payload)
    } else {
      void fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      })
    }
  } catch {
    // Never throw from an error reporter
  }
}
