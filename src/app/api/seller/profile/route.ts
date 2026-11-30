import { NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { assertSellerSession } from '@/lib/auth/assertSellerAccess'
import { serializePotter } from '@/lib/catalog/serialize'

/**
 * GET /api/seller/profile
 * Returns the current seller's potter profile from the database.
 */
export async function GET() {
  try {
    const userId = await assertSellerSession()

    const potter = await prisma.potter.findUnique({
      where: { userId },
    })

    if (!potter) {
      return NextResponse.json(
        { error: 'Seller profile not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(serializePotter(potter))
  } catch (err) {
    if (err instanceof NextResponse) return err
    console.error('Error fetching seller profile:', err)
    return NextResponse.json(
      { error: 'Failed to fetch seller profile' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = await assertSellerSession()

    const potter = await prisma.potter.findUnique({
      where: { userId },
    })

    if (!potter) {
      return NextResponse.json(
        { error: 'Seller profile not found' },
        { status: 404 }
      )
    }

    const body = (await req.json()) as Record<string, unknown>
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

    return NextResponse.json(serializePotter(updated))
  } catch (err) {
    if (err instanceof NextResponse) return err
    console.error('Error updating seller profile:', err)
    return NextResponse.json(
      { error: 'Failed to update seller profile' },
      { status: 500 }
    )
  }
}
