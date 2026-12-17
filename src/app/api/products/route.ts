import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { assertSellerAccess } from '@/lib/auth/assertSellerAccess'
import { authorizeSellerForProduct } from '@/lib/auth/authorizeSellerProduct'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { listProducts } from '@/lib/catalog/products'
import { pickSellerProductFields } from '@/lib/catalog/productMutation'
import { revalidateCatalog } from '@/lib/catalog/revalidate'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'
import { notifyPotterFollowers } from '@/lib/email/orderEmails'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.max(
      1,
      Math.min(100, parseInt(searchParams.get('limit') || '10', 10))
    )

    const textQuery =
      searchParams.get('q') ||
      searchParams.get('name') ||
      searchParams.get('title') ||
      undefined

    const localeParam = searchParams.get('locale')
    const locale =
      localeParam === 'en' || localeParam === 'ja' || localeParam === 'zh'
        ? localeParam
        : null

    const category = searchParams.get('category') || undefined
    const style = searchParams.get('style') || undefined

    const activeStr = searchParams.get('active')
    const inStockStr = searchParams.get('inStock')
    const active: boolean | null =
      typeof activeStr === 'string'
        ? activeStr === 'true' || activeStr === '1'
        : typeof inStockStr === 'string'
          ? inStockStr === 'true' || inStockStr === '1'
          : null

    const priceMinRaw =
      searchParams.get('priceMin') ?? searchParams.get('minPrice') ?? ''
    const priceMaxRaw =
      searchParams.get('priceMax') ?? searchParams.get('maxPrice') ?? ''
    const priceMin = parseFloat(priceMinRaw)
    const priceMax = parseFloat(priceMaxRaw)

    const potterIdRaw = searchParams.get('potterId') || ''
    const potterId = parseInt(potterIdRaw, 10)
    const sortParam = searchParams.get('sort')
    const sort =
      sortParam === 'price_asc' ||
      sortParam === 'price_desc' ||
      sortParam === 'newest'
        ? sortParam
        : null

    const result = await listProducts({
      page,
      limit,
      q: textQuery ?? null,
      locale,
      category: category ?? null,
      style: style ?? null,
      active,
      priceMin: Number.isNaN(priceMin) ? null : priceMin,
      priceMax: Number.isNaN(priceMax) ? null : priceMax,
      potterId: Number.isNaN(potterId) ? null : potterId,
      sort,
    })

    return NextResponse.json(
      {
        products: result.products,
        filters: {
          name: textQuery ?? null,
          locale: locale ?? null,
          category: category ?? null,
          style: style ?? null,
          active: active ?? null,
          priceMin: Number.isNaN(priceMin) ? null : priceMin,
          priceMax: Number.isNaN(priceMax) ? null : priceMax,
          potterId: Number.isNaN(potterId) ? null : potterId,
          sort,
        },
        pagination: result.pagination,
      },
      {
        headers: {
          'Cache-Control':
            'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching products:', error)
    return jsonErrorResponse('Error fetching products', 400)
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()

    const data = await parseJsonBody<Record<string, unknown>>(req)
    const { title, description, price, stock, potterId } = data

    if (
      !title ||
      !description ||
      typeof price !== 'number' ||
      typeof stock !== 'number' ||
      typeof potterId !== 'number'
    ) {
      return jsonErrorResponse('Missing required fields', 400)
    }

    const potter = await prisma.potter.findUnique({
      where: { id: potterId },
    })

    if (!potter || potter.userId !== user.id) {
      return jsonErrorResponse('Forbidden', 403)
    }

    await assertSellerAccess(user.id)

    const safeData = {
      ...pickSellerProductFields(data),
      potterId: potter.id,
    }

    const newProduct = await prisma.product.create({
      data: safeData,
    })

    revalidateCatalog({
      productId: newProduct.id,
      potterId: newProduct.potterId,
    })

    if (!newProduct.isDraft) {
      const productTitle =
        localizedText(asLocalized(newProduct.title), 'en') ||
        `Piece #${newProduct.id}`
      void notifyPotterFollowers({
        potterId: newProduct.potterId,
        productId: newProduct.id,
        productTitle,
      })
    }

    return NextResponse.json(newProduct, { status: 201 })
  } catch (error) {
    return handleApiError(
      error,
      'Failed to create product',
      'Error creating product:'
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuthUser()

    const data = await parseJsonBody<Record<string, unknown>>(req)
    const { id, ...updates } = data

    if (!id) {
      return jsonErrorResponse('Product ID is required', 400)
    }

    const productId = id as number
    await authorizeSellerForProduct(user.id, productId)

    const safeUpdates = pickSellerProductFields(updates)
    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: safeUpdates,
    })

    revalidateCatalog({
      productId: updatedProduct.id,
      potterId: updatedProduct.potterId,
    })

    return NextResponse.json(updatedProduct)
  } catch (error) {
    return handleApiError(
      error,
      'Failed to update product',
      'Error updating product:'
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuthUser()

    const { id } = await parseJsonBody<{ id?: number }>(req)
    if (!id) {
      return jsonErrorResponse('Product ID is required', 400)
    }

    await authorizeSellerForProduct(user.id, id)

    const deleted = await prisma.product.delete({ where: { id } })
    revalidateCatalog({ productId: id, potterId: deleted.potterId })

    return NextResponse.json({ message: 'Product deleted successfully' })
  } catch (error) {
    return handleApiError(
      error,
      'Failed to delete product',
      'Error deleting product:'
    )
  }
}
