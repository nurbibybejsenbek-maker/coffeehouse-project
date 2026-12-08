import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const vips = [
  { number: 101, label: 'VIP 1', kind: 'VIP', seats: 10, minSeats: 1 },
  { number: 102, label: 'VIP 2', kind: 'VIP', seats: 6, minSeats: 5 },
  { number: 103, label: 'VIP 3', kind: 'VIP', seats: 15, minSeats: 1 },
  { number: 104, label: 'VIP 4', kind: 'VIP', seats: 8, minSeats: 1 },
  { number: 105, label: 'VIP 5', kind: 'VIP', seats: 20, minSeats: 18 },
]

const stock = [
  { name: 'Кофе дәні', unit: 'кг', quantity: 12, minQuantity: 3, unitCost: 4500 },
  { name: 'Сүт', unit: 'л', quantity: 20, minQuantity: 5, unitCost: 600 },
  { name: 'Қант', unit: 'кг', quantity: 8, minQuantity: 2, unitCost: 500 },
  { name: 'Сироп', unit: 'дана', quantity: 6, minQuantity: 2, unitCost: 2500 },
]

for (const vip of vips) {
  await prisma.table.upsert({
    where: { number: vip.number },
    update: { label: vip.label, kind: vip.kind, seats: vip.seats, minSeats: vip.minSeats, isActive: true },
    create: vip,
  })
}

for (const item of stock) {
  const existing = await prisma.inventoryItem.findFirst({ where: { name: item.name } })
  if (!existing) await prisma.inventoryItem.create({ data: item })
}

await prisma.user.updateMany({
  where: { email: 'cook@coffeehouse.kz' },
  data: { position: 'Аспаз', salary: 280000, workStart: '08:00', workEnd: '17:00' },
})
await prisma.user.updateMany({
  where: { email: 'waiter@coffeehouse.kz' },
  data: { position: 'Даяшы', salary: 220000, workStart: '10:00', workEnd: '19:00' },
})
await prisma.user.updateMany({
  where: { email: 'admin@coffeehouse.kz' },
  data: { position: 'Басқарушы', salary: 350000, workStart: '09:00', workEnd: '18:00' },
})

console.log('ops seed ok')
await prisma.$disconnect()
