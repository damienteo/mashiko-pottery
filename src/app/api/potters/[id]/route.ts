import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { assertSellerAccess } from '@/lib/auth/assertSellerAccess'
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { getPotterById } from '@/lib/catalog/potters'
import { validatePotterExists } from '@/lib/validation/validatePotterExists'
import { revalidateCatalog } from '@/lib/catalog/revalidate'

async function authorizeSellerForPotter(userId: string, potterId: number) {
  await assertSellerAccess(userId)
  const potter = await validatePotterExists(potterId, prisma)
  if (potter.userId !== userId) {
    throw jsonErrorResponse('Forbidden', 403)
  }
  return potter
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const idNum = parsePositiveIntId(id, 'potter ID')

    const potter = await getPotterById(idNum)
    if (!potter) {
      return new NextResponse(null, { status: 404 })
    }

    return NextResponse.json(potter, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    })
  } catch (err) {
    return handleApiError(err, 'Failed to fetch potter')
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const idNum = parsePositiveIntId(id, 'potter ID')

    const user = await requireAuthUser()
    await authorizeSellerForPotter(user.id, idNum)

    const data = await parseJsonBody<Record<string, unknown>>(req)

    const updatedPotter = await prisma.potter.update({
      where: { id: idNum },
      data: data,
    })

    revalidateCatalog({ potterId: idNum })

    return NextResponse.json(updatedPotter)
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
    const idNum = parsePositiveIntId(id, 'potter ID')

    const user = await requireAuthUser()
    await authorizeSellerForPotter(user.id, idNum)

    await prisma.potter.delete({
      where: { id: idNum },
    })

    revalidateCatalog({ potterId: idNum })

    return new NextResponse(null, { status: 204 })
  } catch (err) {
    return handleApiError(err, 'Delete failed')
  }
}
