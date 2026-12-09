import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const createUserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(2),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'STAFF', 'COOK', 'WAITER']),
})

export async function GET(request: NextRequest) {
  try {
    const { auth, error } = await requireAuth(request, true)
    if (error) return error

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''

    const users = await prisma.user.findMany({
      where: search
        ? {
            OR: [
              { email: { contains: search } },
              { username: { contains: search } },
            ],
          }
        : undefined,
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        position: true,
        salary: true,
        workStart: true,
        workEnd: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { auth, error } = await requireAuth(request, true)
    if (error) return error
    if (auth.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Қызметкерді тек админ қоса алады' },
        { status: 403 }
      )
    }

    const data = createUserSchema.parse(await request.json())
    const email = data.email.trim().toLowerCase()
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json(
        { error: 'User exists', message: 'Бұл email бұрын тіркелген' },
        { status: 409 }
      )
    }

    const user = await prisma.user.create({
      data: {
        email,
        username: data.username.trim(),
        passwordHash: await bcrypt.hash(data.password, 10),
        role: data.role,
      },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        position: true,
        salary: true,
        workStart: true,
        workEnd: true,
        createdAt: true,
        updatedAt: true,
      },
    })
    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}

