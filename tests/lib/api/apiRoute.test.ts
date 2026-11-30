import { NextResponse } from 'next/server'
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from '@/lib/api/apiRoute'

describe('apiRoute helpers', () => {
  it('parses valid JSON request bodies and rejects malformed JSON with 400', async () => {
    const validReq = new Request('http://localhost/api/test', {
      method: 'POST',
      body: JSON.stringify({ ok: true }),
    })
    await expect(parseJsonBody(validReq)).resolves.toEqual({ ok: true })

    const invalidReq = new Request('http://localhost/api/test', {
      method: 'POST',
      body: '{invalid',
    })
    await expect(parseJsonBody(invalidReq)).rejects.toBeInstanceOf(NextResponse)
  })

  it('parses positive integer IDs and rejects invalid values with 400', async () => {
    expect(parsePositiveIntId('42', 'product ID')).toBe(42)
    expect(parsePositiveIntId(7, 'potter ID')).toBe(7)

    let thrown: unknown
    try {
      parsePositiveIntId('0', 'product ID')
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(NextResponse)
    expect((thrown as NextResponse).status).toBe(400)
    await expect((thrown as NextResponse).json()).resolves.toEqual({
      error: 'Invalid product ID',
    })
  })

  it('passes through thrown NextResponse instances and returns 500 JSON otherwise', async () => {
    const forbidden = NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    expect(handleApiError(forbidden, 'Fallback')).toBe(forbidden)

    const syntaxRes = handleApiError(new SyntaxError('bad json'), 'Fallback')
    expect(syntaxRes.status).toBe(400)

    const fallbackRes = handleApiError(new Error('boom'), 'Server failed')
    expect(fallbackRes.status).toBe(500)
    await expect(fallbackRes.json()).resolves.toEqual({
      error: 'Server failed',
    })
  })
})
