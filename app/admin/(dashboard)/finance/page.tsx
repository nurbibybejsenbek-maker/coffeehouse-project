'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { format } from 'date-fns'
import { toast } from '@/hooks/use-toast'

interface Expense {
  id: string
  title: string
  category: string
  amount: number
  spentAt: string
}

interface FinanceData {
  incomeTotal: number
  todayIncome: number
  expenseTotal: number
  profit: number
  salaryFund: number
  expenses: Expense[]
}

const categories = [
  ['RENT', 'Жалдау'],
  ['SALARY', 'Жалақы'],
  ['SUPPLIES', 'Шикізат'],
  ['UTILITIES', 'Коммуналдық'],
  ['OTHER', 'Басқа'],
] as const

export default function FinancePage() {
  const [data, setData] = useState<FinanceData | null>(null)
  const [form, setForm] = useState({ title: '', category: 'SUPPLIES', amount: '' })

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/finance')
    if (response.ok) setData(await response.json())
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function addExpense(event: React.FormEvent) {
    event.preventDefault()
    const response = await fetch('/api/admin/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    })
    if (!response.ok) {
      toast({ title: 'Қате', description: 'Шығыс сақталмады', variant: 'destructive' })
      return
    }
    setForm({ title: '', category: 'SUPPLIES', amount: '' })
    load()
  }

  async function removeExpense(id: string) {
    await fetch(`/api/admin/finance/${id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Қаржы</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardHeader><CardTitle>Бүгінгі кіріс</CardTitle></CardHeader><CardContent className="text-2xl font-bold">{data?.todayIncome.toFixed(0) || 0} ₸</CardContent></Card>
        <Card><CardHeader><CardTitle>Жалпы кіріс</CardTitle></CardHeader><CardContent className="text-2xl font-bold">{data?.incomeTotal.toFixed(0) || 0} ₸</CardContent></Card>
        <Card><CardHeader><CardTitle>Шығыс</CardTitle></CardHeader><CardContent className="text-2xl font-bold">{data?.expenseTotal.toFixed(0) || 0} ₸</CardContent></Card>
        <Card><CardHeader><CardTitle>Таза нәтиже</CardTitle></CardHeader><CardContent className="text-2xl font-bold">{data?.profit.toFixed(0) || 0} ₸</CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Қызметкерлердің айлық қоры</CardTitle></CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data?.salaryFund.toFixed(0) || 0} ₸</p>
          <p className="text-sm text-muted-foreground mt-2">Бұл жоспарлы жалақы. Шығынға түсуі үшін төменде «Жалақы» шығысын жазыңыз.</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Шығыс қосу</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addExpense} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input placeholder="Атауы" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="number" placeholder="Сома" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} required />
            <Button type="submit">Жазу</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Шығыс тізімі</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {data?.expenses.map((expense) => (
            <div key={expense.id} className="flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-medium">{expense.title}</p>
                <p className="text-muted-foreground">{format(new Date(expense.spentAt), 'dd.MM.yyyy')} · {expense.category}</p>
              </div>
              <div className="flex items-center gap-3">
                <span>{expense.amount.toFixed(0)} ₸</span>
                <Button variant="outline" size="sm" onClick={() => removeExpense(expense.id)}>Жою</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
