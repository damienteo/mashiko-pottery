import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import {
  parseUpdateUserProfilePayload,
  ProfileValidationError,
} from '@/lib/user/profilePayload'

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuthUser()

    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
    })

    if (!existingUser) {
      return jsonErrorResponse('User not found', 404)
    }

    const body = await parseJsonBody(req)
    const updateData = await parseUpdateUserProfilePayload(body)

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    })

    return NextResponse.json(updatedUser, { status: 200 })
  } catch (err) {
    if (err instanceof ProfileValidationError) {
      return jsonErrorResponse(err.message, 400)
    }
    return handleApiError(err, 'Failed to update user', 'Error updating user:')
  }
}
