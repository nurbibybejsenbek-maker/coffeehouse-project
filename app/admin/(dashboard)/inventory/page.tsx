'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/hooks/use-toast'

interface StockItem {
  id: string
  name: string
  unit: string
  quantity: number
  minQuantity: number
  unitCost: number
}

export default function InventoryPage() {
  const [items, setItems] = useState<StockItem[]>([])
  const [form, setForm] = useState({ name: '', unit: 'кг', quantity: '0', minQuantity: '1', unitCost: '0' })

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/inventory')
    if (response.ok) setItems(await response.json())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function createItem(event: React.FormEvent) {
    event.preventDefault()
    const response = await fetch('/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        unit: form.unit,
        quantity: Number(form.quantity),
        minQuantity: Number(form.minQuantity),
        unitCost: Number(form.unitCost),
      }),
    })
    if (!response.ok) {
      toast({ title: 'Қате', description: 'Қойма жазбасы сақталмады', variant: 'destructive' })
      return
    }
    setForm({ name: '', unit: 'кг', quantity: '0', minQuantity: '1', unitCost: '0' })
    load()
  }

  async function changeQuantity(item: StockItem, next: number) {
    const response = await fetch(`/api/admin/inventory/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: Math.max(0, next) }),
    })
    if (response.ok) load()
  }

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Қойма</h1>
      <Card>
        <CardHeader><CardTitle>Тауар қосу</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={createItem} className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <Input placeholder="Атауы" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <Input placeholder="Өлшем" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
            <Input type="number" placeholder="Саны" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
            <Input type="number" placeholder="Ең аз қор" value={form.minQuantity} onChange={(event) => setForm({ ...form, minQuantity: event.target.value })} />
            <Input type="number" placeholder="Өзіндік құн" value={form.unitCost} onChange={(event) => setForm({ ...form, unitCost: event.target.value })} />
            <Button type="submit">Қосу</Button>
          </form>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const low = item.quantity <= item.minQuantity
          return (
            <Card key={item.id} className={low ? 'border-destructive' : ''}>
              <CardHeader>
                <CardTitle>{item.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm">
                  {item.quantity} {item.unit} · ең аз {item.minQuantity} · {item.unitCost} ₸
                </p>
                <p className="text-sm font-medium">{low ? 'Қор аз' : 'Қорда бар'}</p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => changeQuantity(item, item.quantity - 1)}>-</Button>
                  <Button variant="outline" onClick={() => changeQuantity(item, item.quantity + 1)}>+</Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
