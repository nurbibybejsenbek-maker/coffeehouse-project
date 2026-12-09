'use client'

import { ReactNode } from 'react'
import { AdminSidebar } from './admin-sidebar'

export function AdminContainer({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-stone-100 text-stone-900">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-8 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-stone-500">Жеке басқару сайты</p>
            <p className="font-semibold">Кофейня операциялары</p>
          </div>
          <a href="/kk" className="text-sm text-stone-500 hover:text-stone-900">
            Клиент сайты
          </a>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  )
}
