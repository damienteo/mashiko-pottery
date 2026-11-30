import { buildEmailRedirectUrl } from '@/lib/auth/authRedirect'

describe('buildEmailRedirectUrl', () => {
  it('encodes safe relative callback into /api/auth/callback next parameter', () => {
    expect(
      buildEmailRedirectUrl('http://localhost:3000', '/en/admin/products?tab=1')
    ).toBe(
      'http://localhost:3000/api/auth/callback?next=%2Fen%2Fadmin%2Fproducts%3Ftab%3D1'
    )
  })

  it('falls back to default locale when callback is missing or unsafe', () => {
    expect(buildEmailRedirectUrl('https://example.com')).toBe(
      'https://example.com/api/auth/callback?next=%2Fja'
    )
    expect(
      buildEmailRedirectUrl('https://example.com', 'https://evil.example/steal')
    ).toBe('https://example.com/api/auth/callback?next=%2Fja')
    expect(buildEmailRedirectUrl('https://example.com', '//evil.example')).toBe(
      'https://example.com/api/auth/callback?next=%2Fja'
    )
  })
})
