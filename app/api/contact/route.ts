import { NextRequest, NextResponse } from 'next/server'
import { getSiteSettings } from '@/lib/site-settings'

/**
 * GET /api/contact
 * Возвращает контактную информацию кофейни
 * Публичный endpoint
 */
export async function GET(request: NextRequest) {
  const site = await getSiteSettings()
  // Получаем локаль из заголовков или query параметров
  const locale = request.headers.get('x-locale') || 
                 new URL(request.url).searchParams.get('locale') || 
                 'kk'

  // Переводы дней недели
  const dayTranslations: Record<string, Record<string, string>> = {
    kk: {
      monday: 'Дүйсенбі',
      tuesday: 'Сейсенбі',
      wednesday: 'Сәрсенбі',
      thursday: 'Бейсенбі',
      friday: 'Жұма',
      saturday: 'Сенбі',
      sunday: 'Жексенбі',
    },
    ru: {
      monday: 'Понедельник',
      tuesday: 'Вторник',
      wednesday: 'Среда',
      thursday: 'Четверг',
      friday: 'Пятница',
      saturday: 'Суббота',
      sunday: 'Воскресенье',
    },
    en: {
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
      sunday: 'Sunday',
    },
  }

  const days = dayTranslations[locale] || dayTranslations.kk

  // Переводы адреса
  const addressTranslations: Record<string, { city: string; country: string; street: string }> = {
    kk: {
      city: 'Алматы',
      country: 'Қазақстан',
      street: 'Абай даңғылы 150',
    },
    ru: {
      city: 'Алматы',
      country: 'Казахстан',
      street: 'Проспект Абая 150',
    },
    en: {
      city: 'Almaty',
      country: 'Kazakhstan',
      street: 'Abay Avenue 150',
    },
  }

  const address = addressTranslations[locale] || addressTranslations.kk

  const contactInfo = {
    address: {
      city: site.city || address.city,
      country: site.country || address.country,
      street: site.street || address.street,
    },
    phone: site.phone,
    email: site.email,
    workingHours: {
      weekdays: {
        days: locale === 'kk' 
          ? `${days.monday} - ${days.friday}`
          : locale === 'ru'
          ? `${days.monday} - ${days.friday}`
          : 'Monday - Friday',
        hours: site.weekdayHours,
      },
      weekend: {
        days: locale === 'kk'
          ? `${days.saturday} - ${days.sunday}`
          : locale === 'ru'
          ? `${days.saturday} - ${days.sunday}`
          : 'Saturday - Sunday',
        hours: site.weekendHours,
      },
    },
    socialMedia: {
      instagram: '@coffeehouse_kz',
      facebook: 'CoffeeHouse Almaty',
    },
  }

  return NextResponse.json(contactInfo, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, must-revalidate',
    },
  })
}





