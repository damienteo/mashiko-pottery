import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { serializeProduct } from '@/lib/catalog/serialize'

export async function GET(req: NextRequest) {
  try {
    const productIdParam = req.nextUrl.searchParams.get('productId')
    const includeProducts =
      req.nextUrl.searchParams.get('include') === 'products'
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        productIdParam
          ? { favorited: false }
          : includeProducts
            ? { products: [] }
            : { productIds: [] },
        { status: 200 }
      )
    }

    if (includeProducts) {
      const favorites = await prisma.favorite.findMany({
        where: { userId: user.id, product: { isDraft: false } },
        include: { product: true },
        orderBy: { createdAt: 'desc' },
      })
      return NextResponse.json(
        { products: favorites.map((f) => serializeProduct(f.product)) },
        { status: 200 }
      )
    }

    if (productIdParam) {
      const productId = Number(productIdParam)
      if (!Number.isInteger(productId) || productId <= 0) {
        return jsonErrorResponse('Invalid productId', 400)
      }
      const existing = await prisma.favorite.findFirst({
        where: { userId: user.id, productId },
        select: { id: true },
      })
      return NextResponse.json(
        { favorited: Boolean(existing) },
        { status: 200 }
      )
    }

    const favorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { productId: true },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(
      { productIds: favorites.map((f) => f.productId) },
      { status: 200 }
    )
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch favorites',
      'Error fetching favorites:'
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody<{ productId?: unknown }>(req)
    const productId = Number(body.productId)
    if (!Number.isInteger(productId) || productId <= 0) {
      return jsonErrorResponse('Valid productId is required', 400)
    }

    const existing = await prisma.favorite.findFirst({
      where: { userId: user.id, productId },
      select: { id: true },
    })

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } })
      return NextResponse.json({ favorited: false }, { status: 200 })
    }

    await prisma.favorite.create({
      data: { userId: user.id, productId },
    })
    return NextResponse.json({ favorited: true }, { status: 201 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to toggle favorite',
      'Error toggling favorite:'
    )
  }
}
