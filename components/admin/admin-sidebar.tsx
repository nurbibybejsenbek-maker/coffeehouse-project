"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  ShoppingCart,
  Calendar,
  UtensilsCrossed,
  Star,
  Users,
  LogOut,
  ChefHat,
  Wallet,
  Warehouse,
  Grid2x2,
  Settings,
} from 'lucide-react'
import { signOut, useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { canSeeReservations } from '@/lib/roles'
import { useEffect, useState } from 'react'

export function AdminSidebar() {
  const t = useTranslations('admin')
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role
  const [pendingReservations, setPendingReservations] = useState(0)

  useEffect(() => {
    if (!canSeeReservations(role)) return
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch('/api/reservations')
        if (!response.ok) return
        const data = await response.json()
        if (!cancelled && Array.isArray(data)) {
          setPendingReservations(data.filter((item) => item.status === 'PENDING' || item.status === 'WAITING').length)
        }
      } catch {
        // The badge stays at the last known count.
      }
    }
    load()
    const timer = setInterval(load, 20000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [role])

  const menuItems = [
    { href: '/admin', label: t('dashboard.title'), icon: LayoutDashboard, key: 'dashboard', roles: ['ADMIN', 'STAFF', 'WAITER'] },
    { href: '/admin/kitchen', label: t('kitchen.title'), icon: ChefHat, key: 'kitchen', roles: ['ADMIN', 'STAFF', 'COOK', 'WAITER'] },
    { href: '/admin/orders', label: 'Тапсырыс және чек', icon: ShoppingCart, key: 'orders', roles: ['ADMIN', 'STAFF', 'WAITER'] },
    { href: '/admin/reservations', label: t('reservations.title'), icon: Calendar, key: 'reservations', roles: ['ADMIN', 'STAFF', 'WAITER'] },
    { href: '/admin/menu', label: t('menu.title'), icon: UtensilsCrossed, key: 'menu', roles: ['ADMIN', 'STAFF'] },
    { href: '/admin/inventory', label: 'Қойма', icon: Warehouse, key: 'inventory', roles: ['ADMIN', 'STAFF'] },
    { href: '/admin/tables', label: 'Үстел және VIP', icon: Grid2x2, key: 'tables', roles: ['ADMIN', 'STAFF'] },
    { href: '/admin/finance', label: 'Қаржы', icon: Wallet, key: 'finance', roles: ['ADMIN'] },
    { href: '/admin/site', label: 'Сайт', icon: Settings, key: 'site', roles: ['ADMIN'] },
    { href: '/admin/reviews', label: t('reviews.title'), icon: Star, key: 'reviews', roles: ['ADMIN', 'STAFF'] },
    { href: '/admin/customers', label: 'Клиенттер', icon: Users, key: 'customers', roles: ['ADMIN', 'STAFF'] },
    { href: '/admin/users', label: 'Қызметкерлер', icon: Users, key: 'users', roles: ['ADMIN'] },
  ].filter((item) => !role || item.roles.includes(role))

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-col bg-stone-950 text-stone-100">
      <div className="border-b border-stone-800 p-6">
        <p className="text-xs uppercase tracking-widest text-amber-400">CoffeeHouse</p>
        <h2 className="text-xl font-bold">Басқару</h2>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = item.href === '/admin'
            ? pathname === '/admin'
            : pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-4 py-2 transition-colors',
                isActive
                  ? 'bg-amber-400 text-stone-950'
                  : 'text-stone-300 hover:bg-stone-800 hover:text-white'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
              {item.key === 'reservations' && pendingReservations > 0 && (
                <span className="ml-auto rounded-full bg-destructive px-2 py-0.5 text-xs text-destructive-foreground">
                  {pendingReservations}
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-stone-800 p-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-stone-200 hover:bg-stone-800 hover:text-white"
          onClick={() => signOut({ callbackUrl: '/admin/login' })}
        >
          <LogOut className="h-5 w-5 mr-3" />
          Шығу
        </Button>
      </div>
    </aside>
  )
}

