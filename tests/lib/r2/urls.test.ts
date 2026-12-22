import { isR2MediaUrl, toR2ThumbUrl } from '@/lib/r2/urls'

describe('R2 media URL helpers', () => {
  it('detects pottery-media.damienteo.com and r2.dev URLs', () => {
    expect(
      isR2MediaUrl('https://pottery-media.damienteo.com/mashiko-mock/abc.webp')
    ).toBe(true)
    expect(isR2MediaUrl('https://pub-123.r2.dev/products/1.webp')).toBe(true)
    expect(
      isR2MediaUrl(
        'https://res.cloudinary.com/devftjm4h/image/upload/v1/mashiko-mock/abc.jpg'
      )
    ).toBe(false)
    expect(isR2MediaUrl('/images/potter-fallback.webp')).toBe(false)
  })

  it('maps full R2 .webp URLs to __thumb.webp siblings without double-suffixing', () => {
    const full = 'https://pottery-media.damienteo.com/mashiko-mock/abc.webp'
    const thumb =
      'https://pottery-media.damienteo.com/mashiko-mock/abc__thumb.webp'
    expect(toR2ThumbUrl(full)).toBe(thumb)
    expect(toR2ThumbUrl(thumb)).toBe(thumb)
    expect(toR2ThumbUrl('/images/local.webp')).toBe('/images/local.webp')
  })
})
