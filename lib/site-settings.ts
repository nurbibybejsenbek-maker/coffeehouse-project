import { prisma } from '@/lib/prisma'

export async function getSiteSettings() {
  const existing = await prisma.siteSetting.findUnique({ where: { id: 'main' } })
  if (existing) return existing
  return prisma.siteSetting.create({ data: { id: 'main' } })
}
