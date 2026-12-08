import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { updateOrderStatusSchema } from '@/lib/dto'
import { requireAuth } from '@/lib/api-auth'
import { allowedOrderStatuses } from '@/lib/roles'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Проверяем авторизацию
    const { auth, error } = await requireAuth(request, false)
    if (error) return error

    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: {
          include: {
            menuItem: true,
          },
        },
        customer: true,
        payment: true,
      },
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { 
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store, must-revalidate',
          },
        }
      )
    }

    // Если клиент (не админ), может видеть только свой заказ
    if (!auth.isStaff && auth.user) {
      const customer = await prisma.customer.findUnique({
        where: { id: auth.user.id },
      })
      if (customer && order.customerId !== customer.id) {
        return NextResponse.json(
          { error: 'Forbidden', message: 'You can only view your own orders' },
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

    return NextResponse.json(order, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { error: 'Failed to fetch order' },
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { auth, error } = await requireAuth(request, false)
    if (error) return error
    if (!auth.isStaff) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Тек қызметкер тапсырыс күйін өзгерте алады' },
        { status: 403 }
      )
    }

    const { id } = await params
    const body = await request.json()
    const { status } = updateOrderStatusSchema.parse(body)
    const allowed = allowedOrderStatuses(auth.user?.role)
    if (allowed !== 'all' && !allowed.includes(status)) {
      return NextResponse.json(
        { error: 'Forbidden', message: 'Бұл рөл тапсырысты осы күйге ауыстыра алмайды' },
        { status: 403 }
      )
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        orderItems: {
          include: {
            menuItem: true,
          },
        },
      },
    })

    return NextResponse.json(order, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Error updating order:', error)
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
      { error: 'Failed to update order' },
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

