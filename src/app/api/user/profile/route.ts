import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

export async function GET() {
  try {
    const user = await requireAuthUser()

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
    })

    if (!profile) {
      return jsonErrorResponse('User not found', 404)
    }

    return NextResponse.json(profile, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    return handleApiError(err, 'Failed to fetch user', 'Error fetching user:')
  }
}
