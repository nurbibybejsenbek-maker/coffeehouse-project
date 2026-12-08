'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/hooks/use-toast'

interface SiteForm {
  cafeName: string
  heroTitle: string
  heroSubtitle: string
  phone: string
  email: string
  city: string
  street: string
  country: string
  weekdayHours: string
  weekendHours: string
}

const emptyForm: SiteForm = {
  cafeName: '',
  heroTitle: '',
  heroSubtitle: '',
  phone: '',
  email: '',
  city: '',
  street: '',
  country: '',
  weekdayHours: '',
  weekendHours: '',
}

export default function SiteSettingsPage() {
  const [form, setForm] = useState<SiteForm>(emptyForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/site')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data) return
        setForm({
          cafeName: data.cafeName || '',
          heroTitle: data.heroTitle || '',
          heroSubtitle: data.heroSubtitle || '',
          phone: data.phone || '',
          email: data.email || '',
          city: data.city || '',
          street: data.street || '',
          country: data.country || '',
          weekdayHours: data.weekdayHours || '',
          weekendHours: data.weekendHours || '',
        })
      })
  }, [])

  function setField(key: keyof SiteForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    const response = await fetch('/api/site', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    if (!response.ok) {
      toast({ title: 'Қате', description: 'Сайт деректері сақталмады', variant: 'destructive' })
      return
    }
    toast({ title: 'Сақталды', description: 'Сайттағы мәтін мен байланыс жаңарды' })
  }

  const fields: Array<[keyof SiteForm, string]> = [
    ['cafeName', 'Кофейня атауы'],
    ['heroTitle', 'Басты бет тақырыбы'],
    ['heroSubtitle', 'Басты бет сипаттамасы'],
    ['phone', 'Телефон'],
    ['email', 'Email'],
    ['city', 'Қала'],
    ['street', 'Көше'],
    ['country', 'Ел'],
    ['weekdayHours', 'Жұмыс күндері'],
    ['weekendHours', 'Демалыс күндері'],
  ]

  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-bold">Сайт</h1>
      <Card>
        <CardHeader>
          <CardTitle>Сайт мәтіні мен байланыс</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={key}>{label}</Label>
                <Input id={key} value={form[key]} onChange={(event) => setField(key, event.target.value)} required={key !== 'heroTitle' && key !== 'heroSubtitle'} />
              </div>
            ))}
            <div className="md:col-span-2">
              <Button type="submit" disabled={saving}>Сақтау</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
