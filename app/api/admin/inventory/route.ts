import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const itemSchema = z.object({
  name: z.string().min(1),
  unit: z.string().min(1).default('дана'),
  quantity: z.number().min(0),
  minQuantity: z.number().min(0).default(0),
  unitCost: z.number().min(0).default(0),
})

export async function GET(request: NextRequest) {
  const { error } = await requireAuth(request, true)
  if (error) return error
  const items = await prisma.inventoryItem.findMany({ orderBy: { name: 'asc' } })
  return NextResponse.json(items)
}

export async function POST(request: NextRequest) {
  try {
    const { error } = await requireAuth(request, true)
    if (error) return error
    const data = itemSchema.parse(await request.json())
    const item = await prisma.inventoryItem.create({ data })
    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create inventory item' }, { status: 500 })
  }
}
