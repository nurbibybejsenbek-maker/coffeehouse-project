import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const updateTableSchema = z.object({
  seats: z.number().int().min(1).max(20).optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAuth(request, true)
    if (error) return error

    const { id } = await params
    const data = updateTableSchema.parse(await request.json())
    const table = await prisma.table.update({
      where: { id },
      data,
    })
    return NextResponse.json(table)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to update table' }, { status: 500 })
  }
}
