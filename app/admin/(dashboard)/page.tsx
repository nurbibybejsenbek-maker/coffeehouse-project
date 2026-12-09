import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { subDays, startOfDay, endOfDay } from 'date-fns'
import { DashboardContent } from '@/components/admin/dashboard-content'
import { redirect } from 'next/navigation'

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (role === 'COOK') {
    redirect('/admin/kitchen')
  }

  const now = new Date()
  const todayStart = startOfDay(now)
  const todayEnd = endOfDay(now)
  const weekStart = startOfDay(subDays(now, 7))
  const monthStart = startOfDay(subDays(now, 30))

  // Get statistics
  const [
    totalOrders,
    todayOrders,
    weekOrders,
    monthOrders,
    totalRevenue,
    todayRevenue,
    weekRevenue,
    monthRevenue,
    totalReservations,
    totalCustomers,
    newCustomers,
    recentOrders,
    topProducts,
    salesData,
    upcomingReservations,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({
      where: {
        placedAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    prisma.order.count({
      where: {
        placedAt: {
          gte: weekStart,
        },
      },
    }),
    prisma.order.count({
      where: {
        placedAt: {
          gte: monthStart,
        },
      },
    }),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: {
        placedAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: {
        placedAt: {
          gte: weekStart,
        },
      },
      _sum: { totalAmount: true },
    }),
    prisma.order.aggregate({
      where: {
        placedAt: {
          gte: monthStart,
        },
      },
      _sum: { totalAmount: true },
    }),
    prisma.reservation.count(),
    prisma.customer.count(),
    prisma.customer.count({
      where: {
        createdAt: {
          gte: monthStart,
        },
      },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: { placedAt: 'desc' },
      include: {
        customer: true,
        orderItems: {
          include: {
            menuItem: true,
          },
        },
      },
    }),
    prisma.orderItem.groupBy({
      by: ['menuItemId'],
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    }),
    prisma.order.findMany({
      where: {
        placedAt: {
          gte: monthStart,
        },
      },
      select: {
        placedAt: true,
        totalAmount: true,
      },
      orderBy: {
        placedAt: 'asc',
      },
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: ['PENDING', 'CONFIRMED'] },
        date: { gte: todayStart },
      },
      include: {
        customer: true,
        table: true,
      },
      orderBy: [{ date: 'asc' }, { time: 'asc' }],
      take: 8,
    }),
  ])

  // Get top products with menu item details
  const topProductsWithDetails = await Promise.all(
    topProducts.map(async (item) => {
      const menuItem = await prisma.menuItem.findUnique({
        where: { id: item.menuItemId },
        select: { name: true, image: true },
      })
      return {
        ...item,
        menuItem,
        totalSold: item._sum.quantity || 0,
      }
    })
  )

  const revenue = totalRevenue._sum.totalAmount || 0
  const todayRev = todayRevenue._sum.totalAmount || 0
  const weekRev = weekRevenue._sum.totalAmount || 0
  const monthRev = monthRevenue._sum.totalAmount || 0

  return (
    <DashboardContent
      session={session}
      todayOrders={todayOrders}
      weekOrders={weekOrders}
      monthOrders={monthOrders}
      todayRev={todayRev}
      weekRev={weekRev}
      monthRev={monthRev}
      totalReservations={totalReservations}
      totalCustomers={totalCustomers}
      newCustomers={newCustomers}
      topProductsWithDetails={topProductsWithDetails}
      salesData={salesData}
      recentOrders={recentOrders}
      upcomingReservations={upcomingReservations.map((reservation) => ({
        id: reservation.id,
        date: reservation.date.toISOString(),
        time: reservation.time,
        partySize: reservation.partySize,
        status: reservation.status,
        customerName: `${reservation.customer.firstName} ${reservation.customer.lastName || ''}`.trim(),
        tableNumber: reservation.table?.number ?? null,
      }))}
    />
  )
}
