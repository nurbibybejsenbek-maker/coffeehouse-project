import type { Metadata } from 'next'
import { AdminRoot } from '@/components/admin/admin-root'

export const metadata: Metadata = {
  title: 'CoffeeHouse Басқару',
  description: 'Кофейняны басқарудың жеке жүйесі. Клиент сайтынан бөлек.',
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminRoot>{children}</AdminRoot>
}
