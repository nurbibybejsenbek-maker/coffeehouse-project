import { prisma } from '@/lib/prisma'

export async function findCustomerByEmail(email: string) {
  const normalized = email.trim().toLowerCase()
  const exact = await prisma.customer.findUnique({
    where: { email: normalized },
  })
  if (exact) return exact

  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM customers WHERE email IS NOT NULL AND lower(email) = ${normalized} LIMIT 1
  `
  const id = rows[0]?.id
  if (!id) return null
  return prisma.customer.findUnique({ where: { id } })
}
