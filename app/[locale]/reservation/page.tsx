"use client"

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/hooks/use-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Calendar } from '@/components/ui/calendar'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { reservationsApi } from '@/lib/api-client'
import { TIME_SLOTS } from '@/lib/table-availability'

// Казахские названия месяцев и дней недели
const kkMonths = [
  'Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым',
  'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'
]

const kkDays = [
  'Жексенбі', 'Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма', 'Сенбі'
]

// Сокращенные названия дней недели для календаря
const kkDaysShort = [
  'Жк', 'Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб'
]

const timeSlots = TIME_SLOTS

interface AvailabilitySlot {
  time: string
  available: boolean
  freeTables: Array<{ id: string; number: number; seats: number; label?: string | null }>
}

export default function ReservationPage() {
  const t = useTranslations('reservation')
  const router = useRouter()
  const locale = useLocale()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  const [loadingTables, setLoadingTables] = useState(false)
  const [selectedTableId, setSelectedTableId] = useState('')

  const reservationSchema = z.object({
    firstName: z.string().min(1, t('firstNameRequired')),
    lastName: z.string().optional(),
    phone: z.string().min(1, t('phoneRequired')),
    email: z.string().email(t('invalidEmail')).optional().or(z.literal('')),
    date: z.date(),
    time: z.string().min(1, t('timeRequired')),
    partySize: z.number().min(1).max(20),
    note: z.string().optional(),
  })

  type ReservationFormData = z.infer<typeof reservationSchema>

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ReservationFormData>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      date: new Date(),
      partySize: 2,
    },
  })

  const selectedTime = watch('time')
  const partySize = watch('partySize')

  useEffect(() => {
    if (!selectedDate || !partySize || partySize < 1) return
    let cancelled = false
    setLoadingTables(true)
    reservationsApi
      .getAvailability(format(selectedDate, 'yyyy-MM-dd'), partySize)
      .then((data) => {
        if (!cancelled) setSlots(data.slots)
      })
      .catch(() => {
        if (!cancelled) setSlots([])
      })
      .finally(() => {
        if (!cancelled) setLoadingTables(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedDate, partySize])

  useEffect(() => {
    const slot = slots.find((item) => item.time === selectedTime)
    if (selectedTime && slot && !slot.available) {
      setValue('time', '')
      setSelectedTableId('')
    }
    if (selectedTableId && slot && !slot.freeTables.some((table) => table.id === selectedTableId)) {
      setSelectedTableId('')
    }
  }, [slots, selectedTime, selectedTableId, setValue])

  const onSubmit = async (data: ReservationFormData) => {
    setIsSubmitting(true)
    try {
      const reservation = await reservationsApi.createReservation({
        ...data,
        date: format(data.date, 'yyyy-MM-dd'),
        tableId: selectedTableId || undefined,
      })

      // Для date-fns используем русскую локаль (так как казахской нет)
      const dateLocale = ru
      toast({
        title: reservation.status === 'WAITING' ? 'Күту тізімі' : t('reservationMade'),
        description: reservation.status === 'WAITING'
          ? 'Бос үстел жоқ. Өтініш күту тізіміне қосылды, қызметкер босаған үстелді тағайындайды.'
          : t('reservationConfirmed', {
              date: format(data.date, 'PPP', { locale: dateLocale }),
              time: data.time,
            }),
      })
      router.push(`/${locale}/reservation/${reservation.id}`)
    } catch (error: any) {
      toast({
        title: t('error'),
        description: error.message || t('reservationFailed'),
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="container py-8 px-4">
      <h1 className="text-4xl font-bold mb-8">{t('title')}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">{t('firstName')} *</Label>
                <Input
                  id="firstName"
                  {...register('firstName')}
                  className={errors.firstName ? 'border-destructive' : ''}
                />
                {errors.firstName && (
                  <p className="text-sm text-destructive mt-1">
                    {errors.firstName.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="lastName">{t('lastName')}</Label>
                <Input id="lastName" {...register('lastName')} />
              </div>
            </div>
            <div>
              <Label htmlFor="phone">{t('phone')} *</Label>
              <Input
                id="phone"
                type="tel"
                {...register('phone')}
                className={errors.phone ? 'border-destructive' : ''}
              />
              {errors.phone && (
                <p className="text-sm text-destructive mt-1">
                  {errors.phone.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && (
                <p className="text-sm text-destructive mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div>
              <Label>{t('date')}</Label>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  setSelectedDate(date)
                  if (date) {
                    setValue('date', date)
                  }
                }}
                disabled={(date) => {
                  const today = new Date()
                  today.setHours(0, 0, 0, 0)
                  return date < today
                }}
                className="rounded-md border"
                locale={locale === 'ru' ? ru : undefined}
                components={
                  locale === 'kk'
                    ? {
                        CaptionLabel: ({ displayMonth }) => {
                          const month = displayMonth.getMonth()
                          const year = displayMonth.getFullYear()
                          return <span>{kkMonths[month]} {year}</span>
                        },
                      }
                    : undefined
                }
                formatters={
                  locale === 'kk'
                    ? {
                        formatWeekdayName: (date) => {
                          return kkDaysShort[date.getDay()]
                        },
                      }
                    : undefined
                }
              />
              {errors.date && (
                <p className="text-sm text-destructive mt-1">
                  {errors.date.message}
                </p>
              )}
            </div>
            <div>
              <Label>{t('time')}</Label>
              <p className="text-sm text-muted-foreground mt-1">{t('holdsFor')}</p>
              {loadingTables && (
                <p className="text-sm text-muted-foreground mt-2">{t('checking')}</p>
              )}
              <div className="grid grid-cols-4 gap-2 mt-2">
                {timeSlots.map((time) => {
                  const slot = slots.find((item) => item.time === time)
                  const [hours, minutes] = time.split(':').map(Number)
                  const slotDate = selectedDate ? new Date(selectedDate) : null
                  if (slotDate) slotDate.setHours(hours, minutes, 0, 0)
                  const inPast = slotDate ? slotDate.getTime() < Date.now() : true
                  const available = Boolean(slot?.available) && !inPast
                  return (
                    <Button
                      key={time}
                      type="button"
                      variant={selectedTime === time ? 'default' : 'outline'}
                      disabled={!available}
                      onClick={() => {
                        setValue('time', time)
                        setSelectedTableId('')
                      }}
                    >
                      {time}
                    </Button>
                  )
                })}
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground mt-2">
                <span>{t('free')}: белсенді</span>
                <span>{t('busy')}: сұр</span>
              </div>
              {errors.time && (
                <p className="text-sm text-destructive mt-1">
                  {errors.time.message}
                </p>
              )}
              {selectedTime && (
                <div className="mt-4 space-y-2">
                  <Label>{t('chooseTable')}</Label>
                  {(() => {
                    const slot = slots.find((item) => item.time === selectedTime)
                    if (!slot || slot.freeTables.length === 0) {
                      return <p className="text-sm text-destructive">{t('noTables')}</p>
                    }
                    return (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant={selectedTableId === '' ? 'default' : 'outline'}
                          onClick={() => setSelectedTableId('')}
                        >
                          {t('anyTable')}
                        </Button>
                        {slot.freeTables.map((table) => (
                          <Button
                            key={table.id}
                            type="button"
                            variant={selectedTableId === table.id ? 'default' : 'outline'}
                            onClick={() => setSelectedTableId(table.id)}
                          >
                            {table.label || `Үстел ${table.number}`} · {table.seats} орын
                          </Button>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="partySize">{t('partySize')}</Label>
              <Input
                id="partySize"
                type="number"
                min="1"
                max="20"
                {...register('partySize', { valueAsNumber: true })}
                className={errors.partySize ? 'border-destructive' : ''}
              />
              {errors.partySize && (
                <p className="text-sm text-destructive mt-1">
                  {errors.partySize.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="note">{t('note')}</Label>
              <Input id="note" {...register('note')} />
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? t('submitting') : t('book')}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

