import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { aiRecommendationSchema } from '@/lib/dto'
import { recommendMenu } from '@/lib/ai/recommend'

const jsonHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, must-revalidate',
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const preferences = aiRecommendationSchema.parse(body)

    const menuItems = await prisma.menuItem.findMany({
      where: { isActive: true },
      include: { category: true },
    })

    const result = recommendMenu(menuItems, preferences)

    return NextResponse.json(result, { headers: jsonHeaders })
  } catch (error) {
    console.error('Error generating recommendations:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400, headers: jsonHeaders }
      )
    }
    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500, headers: jsonHeaders }
    )
  }
}
