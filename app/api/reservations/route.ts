import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { createReservationSchema } from '@/lib/dto'
import { checkAuth, requireAuth } from '@/lib/api-auth'
import { normalizePhone } from '@/lib/utils'
import {
  TIME_SLOTS,
  freeTablesAt,
  reservationDayRange,
} from '@/lib/table-availability'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = createReservationSchema.parse(body)

    // Normalize phone number for consistent storage
    const normalizedPhone = normalizePhone(data.phone)
    const day = reservationDayRange(data.date)
    if (!day || !TIME_SLOTS.includes(data.time)) {
      return NextResponse.json(
        { error: 'Invalid request data', message: 'Күн немесе уақыт дұрыс емес' },
        { status: 400 }
      )
    }

    const requestedStart = new Date(`${data.date}T${data.time}:00`)
    if (requestedStart.getTime() < Date.now() - 60_000) {
      return NextResponse.json(
        { error: 'Invalid request data', message: 'Өткен уақытқа брондау жасалмайды' },
        { status: 400 }
      )
    }

    const auth = await checkAuth(request)
    let customer = null
    if (auth.isAuthenticated && !auth.isStaff && auth.user) {
      customer = await prisma.customer.findUnique({ where: { id: auth.user.id } })
    }
    if (!customer) {
      customer = await prisma.customer.findFirst({
        where: { phone: normalizedPhone },
      })
    }
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: normalizedPhone,
          email: data.email || undefined,
        },
      })
    }

    const reservation = await prisma.$transaction(async (tx) => {
      const tables = await tx.table.findMany({
        where: { isActive: true },
        select: { id: true, number: true, seats: true, minSeats: true },
      })
      const existing = await tx.reservation.findMany({
        where: {
          date: { gte: day.start, lt: day.end },
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        select: { tableId: true, time: true, status: true },
      })
      const openTables = freeTablesAt(tables, data.time, data.partySize, existing)
      const chosen = data.tableId
        ? openTables.find((table) => table.id === data.tableId)
        : openTables[0]

      if (data.tableId && !chosen) {
        throw new Error('NO_FREE_TABLE')
      }

      return tx.reservation.create({
        data: {
          customerId: customer.id,
          tableId: chosen?.id,
          date: day.start,
          time: data.time,
          partySize: data.partySize,
          note: data.note,
          status: chosen ? 'PENDING' : 'WAITING',
        },
        include: {
          customer: true,
          table: true,
        },
      })
    })

    return NextResponse.json(reservation, { 
      status: 201,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error creating reservation:', error)
    if (error instanceof Error && error.message === 'NO_FREE_TABLE') {
      return NextResponse.json(
        { error: 'No free table', message: 'Бұл уақытта сәйкес бос үстел жоқ' },
        { status: 409 }
      )
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, must-revalidate',
          },
        }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create reservation' },
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, must-revalidate',
        },
      }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Требуем авторизацию (админ видит все, клиент - только свои)
    const { auth, error } = await requireAuth(request, false)
    if (error) return error

    const requestedCustomerId = new URL(request.url).searchParams.get('customerId') || undefined
    // Клиент әрқашан тек өз бронын көреді. Қызметкер customerId берсе, сол клиентті көреді.
    let where: any = undefined
    if (requestedCustomerId && auth.isStaff) {
      where = { customerId: requestedCustomerId }
    } else if (!auth.isStaff && auth.user) {
      const customer = await prisma.customer.findUnique({
        where: { id: auth.user.id },
      })
      if (customer) {
        where = { customerId: customer.id }
      } else {
        return NextResponse.json([], {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, must-revalidate',
          },
        })
      }
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        customer: true,
        table: true,
      },
      orderBy: { date: 'asc' },
    })

    const safeReservations = reservations.map((reservation) => ({
      ...reservation,
      customer: reservation.customer
        ? { ...reservation.customer, passwordHash: undefined }
        : reservation.customer,
    }))

    return NextResponse.json(safeReservations, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error fetching reservations:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reservations' },
      { 
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store, must-revalidate',
        },
      }
    )
  }
}

