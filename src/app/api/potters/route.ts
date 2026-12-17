import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { assertSellerAccess } from '@/lib/auth/assertSellerAccess'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import { listPotters } from '@/lib/catalog/potters'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(
      Math.max(1, parseInt(searchParams.get('limit') || '10', 10)),
      100
    )

    const name = searchParams.get('name')
    const style = searchParams.get('style')
    const active = searchParams.get('active')
    const includeProducts = searchParams.get('includeProducts') !== 'false'

    const result = await listPotters({
      page,
      limit,
      name,
      style,
      active: active === 'true' ? true : active === 'false' ? false : null,
      includeProducts,
    })

    return NextResponse.json(
      {
        potters: result.potters,
        filters: { name, style, active },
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
    console.error('Error fetching potters:', error)
    return jsonErrorResponse('Failed to fetch potters', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()
    await assertSellerAccess(user.id)

    const data = await parseJsonBody<Record<string, unknown>>(req)

    const existingPotter = await prisma.potter.findUnique({
      where: { userId: user.id },
    })

    if (existingPotter) {
      return jsonErrorResponse('Potter already exists', 400)
    }

    const newPotter = await prisma.potter.create({
      data: {
        ...(data as Prisma.PotterUncheckedCreateInput),
        userId: user.id,
      },
    })

    return NextResponse.json(newPotter, { status: 201 })
  } catch (err) {
    return handleApiError(err, 'Create failed', 'Create potter failed:')
  }
}
