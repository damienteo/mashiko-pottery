import { NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { requireAuthUser } from '@/lib/auth/apiAuth'
import { handleApiError, parseJsonBody } from '@/lib/api/apiRoute'
import { jsonErrorResponse } from '@/lib/errors/jsonErrorResponse'

export async function GET() {
  try {
    const user = await requireAuthUser()

    const settings = await prisma.userSettings.findUnique({
      where: { userId: user.id },
    })

    return NextResponse.json(settings ?? {})
  } catch (err) {
    return handleApiError(
      err,
      'Failed to fetch settings',
      'Error fetching settings:'
    )
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireAuthUser()

    const body = await parseJsonBody<Record<string, unknown>>(req)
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
      return jsonErrorResponse('Settings not found', 404)
    }

    const updated = await prisma.userSettings.update({
      where: { userId: user.id },
      data,
    })

    return NextResponse.json(updated)
  } catch (err) {
    return handleApiError(
      err,
      'Failed to update settings',
      'Error updating settings:'
    )
  }
}
