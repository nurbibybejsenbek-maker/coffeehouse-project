import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  RESERVATION_DURATION_MINUTES,
  TIME_SLOTS,
  freeTablesAt,
  reservationDayRange,
} from '@/lib/table-availability'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') || ''
    const partySize = Number(searchParams.get('partySize') || '2')
    const day = reservationDayRange(date)

    if (!day || !Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
      return NextResponse.json(
        { error: 'Invalid request data', message: 'Күн мен адам санын дұрыс беріңіз' },
        { status: 400 }
      )
    }

    const [tables, reservations] = await Promise.all([
      prisma.table.findMany({
        where: { isActive: true },
        select: { id: true, number: true, label: true, kind: true, seats: true, minSeats: true },
        orderBy: { number: 'asc' },
      }),
      prisma.reservation.findMany({
        where: {
          date: { gte: day.start, lt: day.end },
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        select: { tableId: true, time: true, status: true },
      }),
    ])

    const slots = TIME_SLOTS.map((time) => {
      const freeTables = freeTablesAt(tables, time, partySize, reservations)
      return {
        time,
        available: freeTables.length > 0,
        freeTables,
      }
    })

    return NextResponse.json(
      {
        date,
        partySize,
        durationMinutes: RESERVATION_DURATION_MINUTES,
        slots,
      },
      {
        headers: {
          'Cache-Control': 'no-store, must-revalidate',
        },
      }
    )
  } catch (error) {
    console.error('Error loading table availability:', error)
    return NextResponse.json(
      { error: 'Failed to load availability' },
      { status: 500 }
    )
  }
}
