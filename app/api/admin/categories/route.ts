import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const createCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
})

function slugFromName(name: string) {
  const latin = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return latin || `category-${Date.now()}`
}

export async function GET(request: NextRequest) {
  const { error } = await requireAuth(request, true)
  if (error) return error

  const categories = await prisma.category.findMany({
    orderBy: { name: 'asc' },
  })
  return NextResponse.json(categories)
}

export async function POST(request: NextRequest) {
  try {
    const { error } = await requireAuth(request, true)
    if (error) return error

    const data = createCategorySchema.parse(await request.json())
    let slug = slugFromName(data.name)
    const existing = await prisma.category.findUnique({ where: { slug } })
    if (existing) slug = `${slug}-${Date.now()}`

    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        slug,
        description: data.description,
      },
    })
    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
