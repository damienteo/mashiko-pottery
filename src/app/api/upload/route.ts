import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { Role } from '@/generated/prisma/enums'
import { requireRoleAccess } from '@/lib/auth/apiAuth'
import { handleApiError } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { uploadImageVariantsToR2 } from '@/lib/r2/client'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
])

function sanitizeFolder(raw: string | null): string {
  if (!raw) return 'drafts/uploads'
  const cleaned = raw
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9/_-]/g, '')
  if (!cleaned || cleaned.includes('..')) return 'drafts/uploads'
  return cleaned
}

export async function POST(req: Request) {
  try {
    await requireRoleAccess(
      [Role.ADMIN, Role.SELLER],
      'Forbidden: Seller or Admin access only'
    )

    const formData = await req.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return jsonErrorResponse('Image file is required', 400)
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return jsonErrorResponse('Image must be between 1 byte and 10 MB', 400)
    }
    if (file.type && !ALLOWED_MIME.has(file.type.toLowerCase())) {
      return jsonErrorResponse('Unsupported image format', 400)
    }

    const folder = sanitizeFolder(
      typeof formData.get('folder') === 'string'
        ? (formData.get('folder') as string)
        : null
    )
    const baseNameRaw =
      typeof formData.get('publicId') === 'string'
        ? (formData.get('publicId') as string)
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '')
        : ''
    const baseName = baseNameRaw || randomUUID().replace(/-/g, '').slice(0, 20)
    const baseKey = `${folder}/${baseName}`

    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await uploadImageVariantsToR2(buffer, baseKey)

    return NextResponse.json({
      url: result.url,
      thumbUrl: result.thumbUrl,
      public_id: result.key,
    })
  } catch (err) {
    return handleApiError(err, 'Failed to upload image', 'R2 upload error:')
  }
}
