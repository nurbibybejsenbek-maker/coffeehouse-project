import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'
import { getSiteSettings } from '@/lib/site-settings'

const siteSchema = z.object({
  cafeName: z.string().min(1),
  heroTitle: z.string(),
  heroSubtitle: z.string(),
  phone: z.string().min(3),
  email: z.string().email(),
  city: z.string().min(1),
  street: z.string().min(1),
  country: z.string().min(1),
  weekdayHours: z.string().min(1),
  weekendHours: z.string().min(1),
})

export async function GET() {
  const settings = await getSiteSettings()
  return NextResponse.json(settings, {
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function PUT(request: NextRequest) {
  try {
    const { auth, error } = await requireAuth(request, true)
    if (error) return error
    if (auth.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden', message: 'Сайтты тек әкімші өзгертеді' }, { status: 403 })
    }
    const data = siteSchema.parse(await request.json())
    const settings = await prisma.siteSetting.upsert({
      where: { id: 'main' },
      update: data,
      create: { id: 'main', ...data },
    })
    return NextResponse.json(settings)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to save site' }, { status: 500 })
  }
}
