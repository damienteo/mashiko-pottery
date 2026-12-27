import { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const r2Hostname = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim()
    return raw ? new URL(raw).hostname : 'pottery-media.damienteo.com'
  } catch {
    return 'pottery-media.damienteo.com'
  }
})()

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['@reduxjs/toolkit', 'react-redux'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920],
    imageSizes: [64, 96, 128, 256, 384, 512],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: r2Hostname,
        pathname: '/**',
      },
      ...(process.env.CLOUDINARY_CLOUD_NAME
        ? [
            {
              protocol: 'https' as const,
              hostname: 'res.cloudinary.com',
              pathname: `/${process.env.CLOUDINARY_CLOUD_NAME}/**`,
            },
          ]
        : []),
    ],
  },
  async headers() {
    const publicAssetCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=604800, stale-while-revalidate=2592000',
      },
    ]
    return [
      { source: '/icons/:path*', headers: publicAssetCache },
      { source: '/home/:path*', headers: publicAssetCache },
      { source: '/images/:path*', headers: publicAssetCache },
      { source: '/pottery/:path*', headers: publicAssetCache },
    ]
  },
}

// ✅ Log APP_ENV during build
console.log(
  '✅ APP_ENV from next.config.js (process.env.NODE_ENV =',
  process.env.NODE_ENV,
  ') → APP_ENV =',
  process.env.APP_ENV
)

const withNextIntl = createNextIntlPlugin()
export default withNextIntl(nextConfig)
