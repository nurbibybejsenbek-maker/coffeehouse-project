export const BACK_OFFICE_ROLES = ['ADMIN', 'STAFF', 'COOK', 'WAITER'] as const

export type BackOfficeRole = (typeof BACK_OFFICE_ROLES)[number]

export function isBackOffice(role?: string | null) {
  return !!role && (BACK_OFFICE_ROLES as readonly string[]).includes(role)
}

export function canCook(role?: string | null) {
  return role === 'ADMIN' || role === 'STAFF' || role === 'COOK'
}

export function canServe(role?: string | null) {
  return role === 'ADMIN' || role === 'STAFF' || role === 'WAITER'
}

export function canSeeReservations(role?: string | null) {
  return role === 'ADMIN' || role === 'STAFF' || role === 'WAITER'
}

export function allowedOrderStatuses(role?: string | null): string[] | 'all' {
  if (role === 'ADMIN' || role === 'STAFF') return 'all'
  if (role === 'COOK') return ['COOKING', 'READY']
  if (role === 'WAITER') return ['COMPLETED', 'CANCELED']
  return []
}
