import { NextRequest, NextResponse } from 'next/server'

import { prisma } from '@/lib/prisma'
import { getFinalisedImagePatch } from '@/lib/cloudinary/finaliseDraftImages'
import { assertAdminAccess } from '@/lib/auth/assertAdminAccess'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { validateProductExists } from '@/lib/validation/validateProductExists'
import { validatePotterExists } from '@/lib/validation/validatePotterExists'
import { revalidateCatalog } from '@/lib/catalog/revalidate'
import { asLocalized, localizedText } from '@/lib/catalog/serialize'
import { notifyPotterFollowers } from '@/lib/email/orderEmails'

export async function POST(req: NextRequest) {
  try {
    await assertAdminAccess()

    const data = await parseJsonBody<Record<string, unknown>>(req)
    const { title, description, price, stock, potterId, isDraft } = data

    // potterId is always required
    if (potterId == null) {
      return jsonErrorResponse('Potter ID is required', 400)
    }

    // If not draft, enforce required fields. In draft mode, they can be empty.
    if (!isDraft) {
      if (!title || !description) {
        return jsonErrorResponse(
          'Title and description are required when not a draft',
          400
        )
      }
      // Allow 0 for price/stock; only reject undefined/null
      if (price == null || stock == null) {
        return jsonErrorResponse(
          'Price and stock are required when not a draft',
          400
        )
      }
      if (
        typeof price !== 'number' ||
        typeof stock !== 'number' ||
        price < 0 ||
        stock < 0
      ) {
        return jsonErrorResponse(
          'Price and stock must be non-negative numbers',
          400
        )
      }
    }

    await validatePotterExists(potterId as number, prisma)

    // Promote draft images before creating the product (temporarily under "temp")
    const tempImagePatch = await getFinalisedImagePatch({
      imageUrl: data.mainImage as string | undefined,
      imageField: 'mainImage',
      photos: data.photos as string[] | undefined,
      folderType: 'products',
      finalId: 'temp',
    })
    Object.assign(data, tempImagePatch)

    const newProduct = await prisma.product.create({
      data: data as Parameters<typeof prisma.product.create>[0]['data'],
    })

    // Move images into the final product ID folder if needed
    const finalPatch = await getFinalisedImagePatch({
      imageUrl: data.mainImage as string | undefined,
      imageField: 'mainImage',
      photos: data.photos as string[] | undefined,
      folderType: 'products',
      finalId: newProduct.id,
    })

    if (Object.keys(finalPatch).length > 0) {
      await prisma.product.update({
        where: { id: newProduct.id },
        data: finalPatch,
      })
    }

    revalidateCatalog({
      productId: newProduct.id,
      potterId: newProduct.potterId,
    })

    if (!newProduct.isDraft) {
      const title =
        localizedText(asLocalized(newProduct.title), 'en') ||
        `Piece #${newProduct.id}`
      void notifyPotterFollowers({
        potterId: newProduct.potterId,
        productId: newProduct.id,
        productTitle: title,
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
    await assertAdminAccess()

    const data = await parseJsonBody<Record<string, unknown>>(req)
    const { id, ...updates } = data

    if (!id) {
      return jsonErrorResponse('Product ID is required', 400)
    }

    const productId = id as number
    const product = await validateProductExists(productId, prisma)
    await validatePotterExists(
      (updates.potterId as number | undefined) ?? product.potterId,
      prisma
    )

    const finalPatch = await getFinalisedImagePatch({
      imageUrl: updates.mainImage as string | undefined,
      imageField: 'mainImage',
      photos: updates.photos as string[] | undefined,
      folderType: 'products',
      finalId: productId,
    })

    const updatePayload = {
      ...updates,
      ...finalPatch,
    }

    // If no fields were provided to update, return the current product
    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(product)
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: updatePayload,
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
    await assertAdminAccess()

    const { id } = await parseJsonBody<{ id?: number }>(req)
    if (!id) {
      return jsonErrorResponse('Product ID is required', 400)
    }

    const product = await validateProductExists(id, prisma)
    await validatePotterExists(product.potterId, prisma)

    await prisma.product.delete({ where: { id } })
    revalidateCatalog({ productId: id, potterId: product.potterId })

    return NextResponse.json({ message: 'Product deleted successfully' })
  } catch (error) {
    return handleApiError(
      error,
      'Failed to delete product',
      'Error deleting product:'
    )
  }
}
