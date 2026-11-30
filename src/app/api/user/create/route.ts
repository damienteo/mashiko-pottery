import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import {
  parseCreateUserProfilePayload,
  ProfileValidationError,
} from '@/lib/user/profilePayload'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getUser()

  if (sessionError || !sessionData.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = sessionData.user.id
  const email = sessionData.user.email

  try {
    // Ensure the user does not already exist in the database
    const existing = await prisma.user.findUnique({ where: { id: userId } })
    if (existing) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    // Explicitly extract and validate only customer-editable registration fields
    // so privileged fields (e.g. role, id, email) cannot be mass-assigned.
    const profileInput = await parseCreateUserProfilePayload(body)

    const newUser = await prisma.user.create({
      data: {
        id: userId,
        email: email ?? '',
        ...profileInput,
      },
    })

    return NextResponse.json(newUser, { status: 201 })
  } catch (err) {
    if (err instanceof ProfileValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('Error creating user:', err)
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    )
  }
}
