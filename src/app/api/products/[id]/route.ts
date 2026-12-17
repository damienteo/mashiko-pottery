import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { authorizeSellerForProduct } from '@/lib/auth/authorizeSellerProduct'
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from '@/lib/api/apiRoute'
import { getProductById } from '@/lib/catalog/products'
import { pickSellerProductFields } from '@/lib/catalog/productMutation'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const idNum = parsePositiveIntId(id, 'product ID')

    const product = await getProductById(idNum)
    if (!product) {
      return new NextResponse(null, { status: 404 })
    }

    return NextResponse.json(product, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    })
  } catch (err) {
    return handleApiError(err, 'Failed to fetch product')
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const idNum = parsePositiveIntId(id, 'product ID')
    const data = await parseJsonBody<Record<string, unknown>>(req)

    const user = await requireAuthUser()
    await authorizeSellerForProduct(user.id, idNum)

    const updated = await prisma.product.update({
      where: { id: idNum },
      data: pickSellerProductFields(data),
    })
    revalidateCatalog({ productId: idNum, potterId: updated.potterId })
    return NextResponse.json(updated)
  } catch (err) {
    return handleApiError(err, 'Update failed')
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const idNum = parsePositiveIntId(id, 'product ID')

    const user = await requireAuthUser()
    await authorizeSellerForProduct(user.id, idNum)

    const deleted = await prisma.product.delete({
      where: { id: idNum },
    })
    revalidateCatalog({ productId: idNum, potterId: deleted.potterId })
    return new NextResponse(null, { status: 204 })
  } catch (err) {
    return handleApiError(err, 'Delete failed')
  }
}
