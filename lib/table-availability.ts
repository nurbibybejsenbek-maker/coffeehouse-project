export const RESERVATION_DURATION_MINUTES = 90

export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
]

const ACTIVE_STATUSES = new Set(['PENDING', 'CONFIRMED'])

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}

export function slotsOverlap(
  first: string,
  second: string,
  duration = RESERVATION_DURATION_MINUTES
) {
  const firstMinutes = timeToMinutes(first)
  const secondMinutes = timeToMinutes(second)
  if (firstMinutes == null || secondMinutes == null) return false
  return Math.abs(firstMinutes - secondMinutes) < duration
}

export function reservationDayRange(date: string) {
  const start = new Date(`${date}T00:00:00.000Z`)
  if (Number.isNaN(start.getTime())) return null
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)
  return { start, end }
}

export interface TableSeat {
  id: string
  number: number
  seats: number
  minSeats?: number
  label?: string | null
  kind?: string
}

export interface BusyReservation {
  tableId: string | null
  time: string
  status: string
}

export function isTableFree(
  tableId: string,
  time: string,
  reservations: BusyReservation[]
) {
  return !reservations.some(
    (reservation) =>
      reservation.tableId === tableId &&
      ACTIVE_STATUSES.has(reservation.status) &&
      slotsOverlap(reservation.time, time)
  )
}

export function freeTablesAt(
  tables: TableSeat[],
  time: string,
  partySize: number,
  reservations: BusyReservation[]
) {
  return tables
    .filter((table) => {
      const minSeats = table.minSeats ?? 1
      return partySize >= minSeats && table.seats >= partySize && isTableFree(table.id, time, reservations)
    })
    .sort((a, b) => a.seats - b.seats || a.number - b.number)
}
