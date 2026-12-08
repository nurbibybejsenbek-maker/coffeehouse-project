'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/hooks/use-toast'

interface TableRow {
  id: string
  number: number
  label?: string | null
  kind?: string
  seats: number
  minSeats?: number
  isActive: boolean
  _count?: { reservations: number }
}

export default function AdminTablesPage() {
  const [tables, setTables] = useState<TableRow[]>([])
  const [loading, setLoading] = useState(true)
  const [number, setNumber] = useState('')
  const [seats, setSeats] = useState('2')

  const loadTables = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/tables')
      if (!response.ok) throw new Error('Үстелдер жүктелмеді')
      setTables(await response.json())
    } catch (error: any) {
      toast({ title: 'Қате', description: error.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTables()
  }, [loadTables])

  async function createTable(event: React.FormEvent) {
    event.preventDefault()
    const response = await fetch('/api/admin/tables', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number: Number(number), seats: Number(seats) }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      toast({ title: 'Қате', description: body.message || 'Үстел қосылмады', variant: 'destructive' })
      return
    }
    setNumber('')
    toast({ title: 'Сәтті', description: 'Үстел қосылды' })
    loadTables()
  }

  async function updateTable(id: string, data: Partial<TableRow>) {
    const response = await fetch(`/api/admin/tables/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      toast({ title: 'Қате', description: 'Үстел жаңартылмады', variant: 'destructive' })
      return
    }
    loadTables()
  }

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Үстел және VIP кабиналар</h1>
      <Card>
        <CardHeader>
          <CardTitle>Жаңа үстел</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createTable} className="flex flex-wrap items-end gap-4">
            <div>
              <Label htmlFor="table-number">Нөмір</Label>
              <Input id="table-number" type="number" min="1" value={number} onChange={(event) => setNumber(event.target.value)} required />
            </div>
            <div>
              <Label htmlFor="table-seats">Орын</Label>
              <Input id="table-seats" type="number" min="1" max="20" value={seats} onChange={(event) => setSeats(event.target.value)} required />
            </div>
            <Button type="submit">Қосу</Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p>Жүктелуде...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tables.map((table) => (
            <Card key={table.id} className={table.isActive ? '' : 'opacity-60'}>
              <CardHeader>
                <CardTitle>{table.label || `Үстел ${table.number}`}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {table.kind === 'VIP' ? 'VIP кабина' : 'Зал'} · {table.minSeats || 1}–{table.seats} адам · брондау {table._count?.reservations || 0}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => updateTable(table.id, { seats: Math.max(1, table.seats - 1) })}>-</Button>
                  <Button variant="outline" size="sm" onClick={() => updateTable(table.id, { seats: Math.min(20, table.seats + 1) })}>+</Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => updateTable(table.id, { isActive: !table.isActive })}
                  >
                    {table.isActive ? 'Жабу' : 'Ашу'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
