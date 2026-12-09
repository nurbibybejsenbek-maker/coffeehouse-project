import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { startOfDay, endOfDay } from 'date-fns'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

const expenseSchema = z.object({
  title: z.string().min(1),
  category: z.enum(['RENT', 'SALARY', 'SUPPLIES', 'UTILITIES', 'OTHER']),
  amount: z.number().positive(),
  note: z.string().optional(),
  spentAt: z.string().optional(),
})

export async function GET(request: NextRequest) {
  const { auth, error } = await requireAuth(request, true)
  if (error) return error
  if (auth.user?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden', message: 'Қаржыны тек әкімші көреді' }, { status: 403 })
  }

  const now = new Date()
  const todayStart = startOfDay(now)
  const todayEnd = endOfDay(now)
  const [income, todayIncome, expenses, salary] = await Promise.all([
    prisma.payment.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { status: 'COMPLETED', paidAt: { gte: todayStart, lte: todayEnd } },
      _sum: { amount: true },
    }),
    prisma.expense.findMany({ orderBy: { spentAt: 'desc' } }),
    prisma.user.aggregate({ _sum: { salary: true } }),
  ])

  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0)
  const incomeTotal = income._sum.amount || 0

  return NextResponse.json({
    incomeTotal,
    todayIncome: todayIncome._sum.amount || 0,
    expenseTotal,
    profit: incomeTotal - expenseTotal,
    salaryFund: salary._sum.salary || 0,
    expenses,
  })
}

export async function POST(request: NextRequest) {
  try {
    const { auth, error } = await requireAuth(request, true)
    if (error) return error
    if (auth.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden', message: 'Қаржыны тек әкімші өзгертеді' }, { status: 403 })
    }
    const data = expenseSchema.parse(await request.json())
    const expense = await prisma.expense.create({
      data: {
        title: data.title,
        category: data.category,
        amount: data.amount,
        note: data.note,
        spentAt: data.spentAt ? new Date(data.spentAt) : new Date(),
      },
    })
    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to save expense' }, { status: 500 })
  }
}
