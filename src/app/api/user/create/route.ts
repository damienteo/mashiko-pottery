import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'
import {
  parseCreateUserProfilePayload,
  ProfileValidationError,
} from '@/lib/user/profilePayload'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuthUser()

    // Ensure the user does not already exist in the database
    const existing = await prisma.user.findUnique({ where: { id: user.id } })
    if (existing) {
      return jsonErrorResponse('User already exists', 400)
    }

    const body = await parseJsonBody(req)

    // Explicitly extract and validate only customer-editable registration fields
    // so privileged fields (e.g. role, id, email) cannot be mass-assigned.
    const profileInput = await parseCreateUserProfilePayload(body)

    const newUser = await prisma.user.create({
      data: {
        id: user.id,
        email: user.email ?? '',
        ...profileInput,
      },
    })

    return NextResponse.json(newUser, { status: 201 })
  } catch (err) {
    if (err instanceof ProfileValidationError) {
      return jsonErrorResponse(err.message, 400)
    }
    return handleApiError(err, 'Failed to create user', 'Error creating user:')
  }
}
