import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import {
  parseUpdateUserProfilePayload,
  ProfileValidationError,
} from '@/lib/user/profilePayload'

export async function PATCH(req: NextRequest) {
  const supabase = await createClient()
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getUser()

  if (sessionError || !sessionData.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = sessionData.user.id

  try {
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const updateData = await parseUpdateUserProfilePayload(body)

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    return NextResponse.json(updatedUser, { status: 200 })
  } catch (err) {
    if (err instanceof ProfileValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    console.error('Error updating user:', err)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}
