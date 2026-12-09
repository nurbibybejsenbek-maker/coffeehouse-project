'use client'

import { usePathname } from 'next/navigation'
import { SessionProvider } from 'next-auth/react'
import { AdminIntlProvider } from '@/components/admin/intl-provider'

export function AdminRoot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isLogin = pathname === '/admin/login' || pathname?.startsWith('/admin/login')

  if (isLogin) {
    return <AdminIntlProvider>{children}</AdminIntlProvider>
  }

  return (
    <SessionProvider>
      <AdminIntlProvider>{children}</AdminIntlProvider>
    </SessionProvider>
  )
}
