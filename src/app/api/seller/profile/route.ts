import { NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { requireSellerPotter } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { serializePotter } from '@/lib/catalog/serialize'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

/**
 * GET /api/seller/profile
 * Returns the current seller's potter profile from the database.
 */
export async function GET() {
  try {
    const { potter } = await requireSellerPotter()
    return NextResponse.json(serializePotter(potter))
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch seller profile',
      'Error fetching seller profile:'
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const { potter } = await requireSellerPotter()

    const body = await parseJsonBody<Record<string, unknown>>(req)
    const data: Prisma.PotterUpdateInput = {}
    if (body.name !== undefined) {
      data.name = body.name as Prisma.InputJsonValue
    }
    if (body.bio !== undefined) {
      data.bio = body.bio as Prisma.InputJsonValue
    }
    if (body.style !== undefined) {
      data.style = body.style === null ? Prisma.DbNull : body.style
    }
    if (typeof body.imageUrl === 'string' || body.imageUrl === null) {
      data.imageUrl = body.imageUrl
    }
    if (Array.isArray(body.photos)) {
      data.photos = body.photos.filter(
        (p): p is string => typeof p === 'string'
      )
    }
    if (typeof body.active === 'boolean') {
      data.active = body.active
    }

    const updated = await prisma.potter.update({
      where: { id: potter.id },
      data,
    })

    revalidateCatalog({ potterId: potter.id })

    return NextResponse.json(serializePotter(updated))
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update seller profile',
      'Error updating seller profile:'
    )
  }
}
