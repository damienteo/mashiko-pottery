import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import {
  clampQuantityToStock,
  parseCartLocale,
  parseCartPatchBody,
  parseCartPostBody,
  parsePositiveInt,
  serializeCartRows,
} from '@/lib/cart/cartValidation'
import type { Locale } from '@/types/i18n'

async function getAuthenticatedUserId(): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null
  return user.id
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
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

  try {
    const items = await fetchSerializedCart(userId, locale)
    return NextResponse.json(items, { status: 200 })
  } catch (err) {
    console.error('Error fetching cart:', err)
    return NextResponse.json({ error: 'Failed to fetch cart' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const mutations = parseCartPostBody(body)
  if (!mutations) {
    return NextResponse.json({ error: 'Invalid cart payload' }, { status: 400 })
  }

  const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    })
    if (!dbUser) {
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      )
    }

    if (mutations.length > 0) {
      await prisma.$transaction(async (tx) => {
        for (const { productId, quantity } of mutations) {
          const product = await tx.product.findFirst({
            where: { id: productId, isDraft: false },
            select: { id: true, stock: true },
          })
          if (!product) continue

          const existing = await tx.cartItem.findFirst({
            where: { userId, productId },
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
              data: { userId, productId, quantity: nextQuantity },
            })
          }
        }
      })
    }

    const items = await fetchSerializedCart(userId, locale)
    return NextResponse.json(items, { status: 200 })
  } catch (err) {
    console.error('Error adding to cart:', err)
    return NextResponse.json(
      { error: 'Failed to update cart' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = parseCartPatchBody(body)
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid cart payload' }, { status: 400 })
  }

  const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

  try {
    if (parsed.quantity <= 0) {
      await prisma.cartItem.deleteMany({
        where: { userId, productId: parsed.productId },
      })
    } else {
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
      })
      if (!dbUser) {
        return NextResponse.json(
          { error: 'User profile not found' },
          { status: 404 }
        )
      }

      const product = await prisma.product.findFirst({
        where: { id: parsed.productId, isDraft: false },
        select: { id: true, stock: true },
      })
      if (!product) {
        return NextResponse.json(
          { error: 'Product not found' },
          { status: 404 }
        )
      }

      const clamped = clampQuantityToStock(parsed.quantity, product.stock)
      await prisma.$transaction(async (tx) => {
        const existing = await tx.cartItem.findFirst({
          where: { userId, productId: parsed.productId },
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
              userId,
              productId: parsed.productId,
              quantity: clamped,
            },
          })
        }
      })
    }

    const items = await fetchSerializedCart(userId, locale)
    return NextResponse.json(items, { status: 200 })
  } catch (err) {
    console.error('Error updating cart quantity:', err)
    return NextResponse.json(
      { error: 'Failed to update cart' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  const userId = await getAuthenticatedUserId()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rawProductId = req.nextUrl.searchParams.get('productId')
  const locale = parseCartLocale(req.nextUrl.searchParams.get('locale'))

  if (rawProductId !== null) {
    const productId = parsePositiveInt(rawProductId)
    if (!productId) {
      return NextResponse.json({ error: 'Invalid productId' }, { status: 400 })
    }

    try {
      await prisma.cartItem.deleteMany({
        where: { userId, productId },
      })
      const items = await fetchSerializedCart(userId, locale)
      return NextResponse.json(items, { status: 200 })
    } catch (err) {
      console.error('Error removing cart item:', err)
      return NextResponse.json(
        { error: 'Failed to remove cart item' },
        { status: 500 }
      )
    }
  }

  try {
    await prisma.cartItem.deleteMany({
      where: { userId },
    })
    return NextResponse.json([], { status: 200 })
  } catch (err) {
    console.error('Error clearing cart:', err)
    return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 })
  }
}
