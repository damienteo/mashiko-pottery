import { NextResponse } from 'next/server'
import type { Prisma } from '@/generated/prisma/client'

import { prisma } from '@/lib/prisma'
import { assertAdminAccess } from '@/lib/auth/assertAdminAccess'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { validateUserExists } from '@/lib/validation/validateUserExists'
import { updateUserRole } from '@/lib/user/updateUserRole'
import { getFinalisedImagePatch } from '@/lib/cloudinary/finaliseDraftImages'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

export async function POST(req: Request) {
  try {
    await assertAdminAccess()

    const { userId, name, bio, style, imageUrl, photos } = await parseJsonBody<{
      userId: string
      name?: Prisma.InputJsonValue
      bio?: Prisma.InputJsonValue
      style?: Prisma.InputJsonValue
      imageUrl?: string
      photos?: string[]
    }>(req)

    await validateUserExists(userId)

    const existingPotter = await prisma.potter.findUnique({ where: { userId } })
    if (existingPotter) {
      return jsonErrorResponse('User is already a potter', 400)
    }

    const potter = await prisma.potter.create({
      data: { userId, name, bio, style, imageUrl },
    })

    const imagePatch = await getFinalisedImagePatch({
      imageUrl,
      imageField: 'imageUrl',
      photos,
      folderType: 'potters',
      finalId: potter.id,
    })

    if (Object.keys(imagePatch).length > 0) {
      await prisma.potter.update({
        where: { id: potter.id },
        data: imagePatch,
      })
    }

    await updateUserRole(userId, 'SELLER')
    revalidateCatalog({ potterId: potter.id })

    return NextResponse.json({ potter }, { status: 201 })
  } catch (error) {
    return handleApiError(
      error,
      'Failed to create potter',
      'Error creating potter:'
    )
  }
}

export async function PATCH(req: Request) {
  try {
    await assertAdminAccess()

    const { userId, name, bio, style, imageUrl, photos, active } =
      await parseJsonBody<{
        userId: string
        name?: Prisma.InputJsonValue
        bio?: Prisma.InputJsonValue
        style?: Prisma.InputJsonValue
        imageUrl?: string
        photos?: string[]
        active?: boolean
      }>(req)

    const potter = await prisma.potter.findUnique({ where: { userId } })
    if (!potter) {
      return jsonErrorResponse('Potter not found', 404)
    }

    const updatedPotter = await prisma.potter.update({
      where: { userId },
      data: { name, bio, style, imageUrl, active },
    })

    const imagePatch = await getFinalisedImagePatch({
      imageUrl,
      imageField: 'imageUrl',
      photos,
      folderType: 'potters',
      finalId: potter.id,
    })

    if (Object.keys(imagePatch).length > 0) {
      await prisma.potter.update({
        where: { id: potter.id },
        data: imagePatch,
      })
    }

    revalidateCatalog({ potterId: potter.id })

    return NextResponse.json({ potter: updatedPotter }, { status: 200 })
  } catch (error) {
    return handleApiError(
      error,
      'Failed to update potter',
      'Error updating potter:'
    )
  }
}

export async function DELETE(req: Request) {
  try {
    await assertAdminAccess()

    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return jsonErrorResponse('Missing userId', 400)
    }

    const potter = await prisma.potter.findUnique({ where: { userId } })
    if (!potter) {
      return jsonErrorResponse('Potter not found', 404)
    }

    await prisma.potter.delete({ where: { userId } })

    await updateUserRole(userId, 'CUSTOMER')
    revalidateCatalog({ potterId: potter.id })

    return NextResponse.json(
      { message: 'Potter deleted and user role reverted.' },
      { status: 200 }
    )
  } catch (error) {
    return handleApiError(
      error,
      'Failed to delete potter',
      'Error deleting potter:'
    )
  }
}
