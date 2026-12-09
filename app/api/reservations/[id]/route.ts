import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { checkAuth, requireAuth } from '@/lib/api-auth'
import { canSeeReservations } from '@/lib/roles'
import { freeTablesAt, reservationDayRange } from '@/lib/table-availability'

const updateReservationStatusSchema = z.object({
  status: z.enum(['PENDING', 'WAITING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED']).optional(),
  tableId: z.string().min(1).optional(),
}).refine((data) => data.status || data.tableId, {
  message: 'Status or table is required',
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Требуем админ доступ для обновления бронирования
    const { auth, error } = await requireAuth(request, false)
    if (error) return error
    if (!canSeeReservations(auth.user?.role)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Брондауды растауға рұқсат жоқ' },
        { status: 403 }
      )
    }

    const { id } = await params
    const body = await request.json()
    const data = updateReservationStatusSchema.parse(body)
    const current = await prisma.reservation.findUnique({ where: { id } })
    if (!current) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 })
    }

    if (data.tableId && !['CANCELLED', 'COMPLETED'].includes(data.status || current.status)) {
      const dayKey = current.date.toISOString().slice(0, 10)
      const day = reservationDayRange(dayKey)
      const tables = await prisma.table.findMany({
        where: { isActive: true },
        select: { id: true, number: true, seats: true, minSeats: true },
      })
      const existing = day
        ? await prisma.reservation.findMany({
            where: {
              id: { not: id },
              date: { gte: day.start, lt: day.end },
              status: { in: ['PENDING', 'CONFIRMED'] },
            },
            select: { tableId: true, time: true, status: true },
          })
        : []
      const open = freeTablesAt(tables, current.time, current.partySize, existing)
      if (!open.some((table) => table.id === data.tableId)) {
        return NextResponse.json(
          { error: 'Table busy', message: 'Таңдалған үстел бұл уақытта бос емес немесе орын жеткіліксіз' },
          { status: 409 }
        )
      }
    }

    const releaseTable = data.status && ['REJECTED', 'CANCELLED', 'WAITING'].includes(data.status)
    const reservation = await prisma.reservation.update({
      where: { id },
      data: {
        ...(data.status ? { status: data.status } : {}),
        ...(data.tableId ? { tableId: data.tableId } : {}),
        ...(releaseTable && !data.tableId ? { tableId: null } : {}),
      },
      include: {
        customer: true,
        table: true,
      },
    })

    return NextResponse.json(reservation, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error updating reservation:', error)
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
      { error: 'Failed to update reservation' },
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Проверяем авторизацию (админ видит все, клиент - только свои)
    const auth = await checkAuth(request)
    const { id } = await params
    const reservation = await prisma.reservation.findUnique({
      where: { id },
      include: {
        customer: true,
        table: true,
      },
    })

    if (!reservation) {
      return NextResponse.json(
        { error: 'Reservation not found' },
        { 
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, must-revalidate',
          },
        }
      )
    }

    // Если клиент (не админ), может видеть только свою резервацию
    if (auth.isAuthenticated && !auth.isStaff && auth.user) {
      const customer = await prisma.customer.findUnique({
        where: { id: auth.user.id },
      })
      if (customer && reservation.customerId !== customer.id) {
        return NextResponse.json(
          { error: 'Forbidden', message: 'You can only view your own reservations' },
          { 
            status: 403,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store, must-revalidate',
            },
          }
        )
      }
    }

    return NextResponse.json(reservation, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error fetching reservation:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reservation' },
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

