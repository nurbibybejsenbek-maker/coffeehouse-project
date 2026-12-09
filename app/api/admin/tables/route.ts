import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const createTableSchema = z.object({
  number: z.number().int().positive(),
  seats: z.number().int().min(1).max(20),
})

export async function GET(request: NextRequest) {
  const { error } = await requireAuth(request, true)
  if (error) return error

  const tables = await prisma.table.findMany({
    orderBy: { number: 'asc' },
    include: {
      _count: { select: { reservations: true } },
    },
  })
  return NextResponse.json(tables)
}

export async function POST(request: NextRequest) {
  try {
    const { error } = await requireAuth(request, true)
    if (error) return error

    const data = createTableSchema.parse(await request.json())
    const taken = await prisma.table.findUnique({ where: { number: data.number } })
    if (taken) {
      return NextResponse.json(
        { error: 'Table exists', message: 'Бұл нөмірде үстел бар' },
        { status: 409 }
      )
    }

    const table = await prisma.table.create({
      data: { number: data.number, seats: data.seats, isActive: true },
    })
    return NextResponse.json(table, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create table' }, { status: 500 })
  }
}
