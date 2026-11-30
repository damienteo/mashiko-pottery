import { NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const settings = await prisma.userSettings.findUnique({
      where: { userId: user.id },
    })

    return NextResponse.json(settings ?? {})
  } catch (err) {
    console.error('Error fetching settings:', err)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await req.json()) as Record<string, unknown>
    const data: Prisma.UserSettingsUpdateInput = {}
    if (typeof body.preferredLang === 'string') {
      data.preferredLang = body.preferredLang
    }
    if (typeof body.receiveEmails === 'boolean') {
      data.receiveEmails = body.receiveEmails
    }
    if (typeof body.receiveSMS === 'boolean') {
      data.receiveSMS = body.receiveSMS
    }
    if (typeof body.timezone === 'string' || body.timezone === null) {
      data.timezone = body.timezone
    }
    if (typeof body.referralCode === 'string' || body.referralCode === null) {
      data.referralCode = body.referralCode
    }
    if (typeof body.onboardingStep === 'number') {
      data.onboardingStep = body.onboardingStep
    }
    if (typeof body.gdprConsent === 'boolean') {
      data.gdprConsent = body.gdprConsent
    }

    const existing = await prisma.userSettings.findUnique({
      where: { userId: user.id },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Settings not found' }, { status: 404 })
    }

    const updated = await prisma.userSettings.update({
      where: { userId: user.id },
      data,
    })

    return NextResponse.json(updated)
  } catch (err) {
    console.error('Error updating settings:', err)
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    )
  }
}
