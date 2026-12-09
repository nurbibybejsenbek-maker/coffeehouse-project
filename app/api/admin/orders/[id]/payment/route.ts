import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/api-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAuth(request, true)
    if (error) return error

    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      include: { payment: true },
    })
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    const payment = order.payment
      ? await prisma.payment.update({
          where: { orderId: id },
          data: {
            status: 'COMPLETED',
            paidAt: new Date(),
            transactionId: order.payment.transactionId || `CASH-${Date.now()}`,
          },
        })
      : await prisma.payment.create({
          data: {
            orderId: id,
            method: 'CASH',
            status: 'COMPLETED',
            amount: order.totalAmount,
            paidAt: new Date(),
            transactionId: `CASH-${Date.now()}`,
          },
        })

    const shouldAdvance = ['NEW', 'PENDING', 'CONFIRMED'].includes(order.status)
    const updated = await prisma.order.update({
      where: { id },
      data: shouldAdvance ? { status: 'PAID' } : {},
      include: {
        payment: true,
        customer: true,
        orderItems: { include: { menuItem: true } },
      },
    })

    return NextResponse.json({ ...updated, payment })
  } catch (error) {
    console.error('Error confirming payment:', error)
    return NextResponse.json({ error: 'Failed to confirm payment' }, { status: 500 })
  }
}
