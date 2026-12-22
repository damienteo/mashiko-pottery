'use client'

import Image, { type ImageProps } from 'next/image'
import { isR2MediaUrl } from '@/lib/r2/urls'
import { resolveSmartImageLoader } from '@/lib/smartImageLoader'

function isUnoptimizedSrc(src: ImageProps['src']): boolean {
  return (
    typeof src === 'string' && (/^(data:|blob:)/.test(src) || isR2MediaUrl(src))
  )
}

/**
 * Pre-generated Cloudflare R2 WebP assets are served directly with `unoptimized`
 * (zero Vercel Image Transformations / Fast Origin Transfer). Local files use
 * Next's default `/_next/image` optimiser, and legacy Cloudinary URLs fall back
 * to `cloudinaryLoader`.
 */
export default function SmartImage({ alt, src, ...props }: ImageProps) {
  if (isUnoptimizedSrc(src)) {
    return <Image {...props} src={src} alt={alt} unoptimized />
  }

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      loader={
        typeof src === 'string' ? resolveSmartImageLoader(src) : undefined
      }
    />
  )
}
