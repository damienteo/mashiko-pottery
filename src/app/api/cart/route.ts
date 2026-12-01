import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import {
  clampQuantityToStock,
  parseCartLocale,
  parseCartPatchBody,
  parseCartPostBody,
  serializeCartRows,
} from '@/lib/cart/cartValidation'
import type { Locale } from '@/types/i18n'

async function ensureDbUserProfile(userId: string) {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  })
  if (!dbUser) {
    throw jsonErrorResponse('User profile not found', 404)
  }
}

async function fetchSerializedCart(userId: string, locale: Locale) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          title: true,
          price: true,
          stock: true,
          photos: true,
          mainImage: true,
          isDraft: true,
        },
      },
    },
    orderBy: { addedAt: 'asc' },
  })

  return serializeCartRows(rows, locale)
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))
    const items = await fetchSerializedCart(user.id, locale)
    return NextResponse.json(items, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    return handleApiError(err, 'Failed to fetch cart', 'Error fetching cart:')
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody(req)
    const mutations = parseCartPostBody(body)
    if (!mutations) {
      return jsonErrorResponse('Invalid cart payload', 400)
    }

    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))
    await ensureDbUserProfile(user.id)

    if (mutations.length > 0) {
      await prisma.$transaction(async (tx) => {
        for (const { productId, quantity } of mutations) {
          const product = await tx.product.findFirst({
            where: { id: productId, isDraft: false },
            select: { id: true, stock: true },
          })
          if (!product) continue

          const existing = await tx.cartItem.findFirst({
            where: { userId: user.id, productId },
          })

          const nextQuantity = clampQuantityToStock(
            (existing?.quantity ?? 0) + quantity,
            product.stock
          )
          if (nextQuantity <= 0) continue

          if (existing) {
            await tx.cartItem.update({
              where: { id: existing.id },
              data: { quantity: nextQuantity },
            })
          } else {
            await tx.cartItem.create({
              data: { userId: user.id, productId, quantity: nextQuantity },
            })
          }
        }
      })
    }

    const items = await fetchSerializedCart(user.id, locale)
    return NextResponse.json(items, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    return handleApiError(err, 'Failed to update cart', 'Error adding to cart:')
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const body = await parseJsonBody(req)
    const parsed = parseCartPatchBody(body)
    if (!parsed) {
      return jsonErrorResponse('Invalid cart payload', 400)
    }

    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

    if (parsed.quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId: parsed.productId },
      })
    } else {
      await ensureDbUserProfile(user.id)

      const product = await prisma.product.findFirst({
        where: { id: parsed.productId, isDraft: false },
        select: { id: true, stock: true },
      })
      if (!product) {
        return jsonErrorResponse('Product not found', 404)
      }

      const clamped = clampQuantityToStock(parsed.quantity, product.stock)
      await prisma.$transaction(async (tx) => {
        const existing = await tx.cartItem.findFirst({
          where: { userId: user.id, productId: parsed.productId },
        })
        if (clamped <= 0) {
          if (existing) {
            await tx.cartItem.delete({ where: { id: existing.id } })
          }
          return
        }
        if (existing) {
          await tx.cartItem.update({
            where: { id: existing.id },
            data: { quantity: clamped },
          })
        } else {
          await tx.cartItem.create({
            data: {
              userId: user.id,
              productId: parsed.productId,
              quantity: clamped,
            },
          })
        }
      })
    }

    const items = await fetchSerializedCart(user.id, locale)
    return NextResponse.json(items, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update cart',
      'Error updating cart quantity:'
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    const rawProductId = req.nextUrl.searchParams.get('productId')
    const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

    if (rawProductId !== null) {
      const productId = parsePositiveIntId(rawProductId, 'productId')
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      })
      const items = await fetchSerializedCart(user.id, locale)
      return NextResponse.json(items, {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-store',
        },
      })
    }

    await prisma.cartItem.deleteMany({
      where: { userId: user.id },
    })
    return NextResponse.json([], { status: 200 })
  } catch (err) {
    return handleApiError(
      err,
      'Failed to remove cart item',
      'Error removing cart item:'
    )
  }
}
