import { NextResponse } from 'next/server'

/**
 * Legacy Cloudinary upload-signature endpoint retired after migrating media
 * storage to Cloudflare R2 (`POST /api/upload`).
 */
export async function POST() {
  return NextResponse.json(
    { error: 'Cloudinary uploads retired. Use POST /api/upload instead.' },
    { status: 410 }
  )
}
