import { NextResponse } from 'next/server'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { parsePositiveInt } from '@/lib/validation/parsePositiveInt'

/**
 * Parse a JSON request body or throw a standardized 400 NextResponse.
 */
export async function parseJsonBody<T = Record<string, unknown>>(
  req: Request
): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw jsonErrorResponse('Invalid JSON body', 400)
  }
}

/**
 * Parse a positive integer ID or throw a standardized 400 NextResponse.
 */
export function parsePositiveIntId(raw: unknown, label = 'ID'): number {
  const parsed = parsePositiveInt(raw)
  if (!parsed) {
    throw jsonErrorResponse(`Invalid ${label}`, 400)
  }
  return parsed
}

/**
 * Normalize API handler exceptions into NextResponse objects, passing through
 * intentionally thrown Response/NextResponse guards and returning JSON 500 on
 * unexpected failures.
 */
export function handleApiError(
  err: unknown,
  fallbackMessage: string,
  logLabel?: string
): NextResponse {
  if (err instanceof Response) {
    return err as NextResponse
  }
  if (err instanceof SyntaxError) {
    return jsonErrorResponse('Invalid JSON body', 400)
  }
  if (logLabel) {
    console.error(logLabel, err)
  }
  return jsonErrorResponse(fallbackMessage, 500)
}
