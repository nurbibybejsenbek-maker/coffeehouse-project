'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Coffee, Cookie, Droplets, Leaf, Moon, ShoppingCart, Sparkles, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { aiApi, type AIRecommendationItem, type AIRecommendationResponse } from '@/lib/api-client'
import { useCart } from '@/hooks/use-cart'
import { toast } from '@/hooks/use-toast'
import {
  MOOD_PRESETS,
  type AdvisorPreferences,
  type Budget,
  type DrinkStyle,
  type FoodStyle,
  type Intent,
  type Mood,
  type Occasion,
  type Strength,
  type Taste,
} from '@/lib/ai/prefs'

const TASTE_OPTIONS: Taste[] = ['bitter', 'sweet', 'sour', 'chocolate', 'creamy', 'classic', 'fruity']
const DRINK_OPTIONS: DrinkStyle[] = ['hot_coffee', 'cold_coffee', 'with_milk', 'black', 'tea', 'juice', 'any']
const STRENGTH_OPTIONS: Strength[] = ['strong', 'medium', 'light', 'none']
const OCCASION_OPTIONS: Occasion[] = ['morning', 'afternoon', 'evening', 'social']
const FOOD_OPTIONS: FoodStyle[] = ['pastry', 'sweet', 'chocolate', 'creamy', 'none']
const BUDGET_OPTIONS: Budget[] = ['low', 'mid', 'any']
const INTENT_OPTIONS: Intent[] = ['drink', 'food', 'both', 'surprise']

const MOOD_ORDER: Array<{ id: Mood; icon: typeof Sun }> = [
  { id: 'morning', icon: Sun },
  { id: 'sweet_break', icon: Cookie },
  { id: 'cold_light', icon: Droplets },
  { id: 'cozy', icon: Moon },
  { id: 'no_coffee', icon: Leaf },
  { id: 'classic', icon: Coffee },
]

interface FormState {
  intent: Intent
  tastes: Taste[]
  drinkStyles: DrinkStyle[]
  strength?: Strength
  occasion?: Occasion
  foodStyles: FoodStyle[]
  budget?: Budget
}

const EMPTY_FORM: FormState = {
  intent: 'both',
  tastes: [],
  drinkStyles: [],
  foodStyles: [],
}

function formFromPreset(mood: Mood): FormState {
  const preset = MOOD_PRESETS[mood]
  return {
    intent: preset.intent ?? 'both',
    tastes: [...(preset.tastes ?? [])],
    drinkStyles: [...(preset.drinkStyles ?? [])],
    strength: preset.strength,
    occasion: preset.occasion,
    foodStyles: [...(preset.foodStyles ?? [])],
    budget: preset.budget,
  }
}

function toRequest(form: FormState): AdvisorPreferences {
  return {
    intent: form.intent,
    tastes: form.tastes,
    drinkStyles: form.drinkStyles,
    strength: form.strength,
    occasion: form.occasion,
    foodStyles: form.foodStyles,
    budget: form.budget,
  }
}

export function AiAdvisor() {
  const t = useTranslations('home')
  const locale = useLocale()
  const { addItem } = useCart()
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [activeMood, setActiveMood] = useState<Mood | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [result, setResult] = useState<AIRecommendationResponse | null>(null)

  async function recommend(next = form) {
    setLoading(true)
    setError(false)
    try {
      const data = await aiApi.getRecommendations(toRequest(next))
      setResult(data)
    } catch (requestError) {
      console.error(requestError)
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  function chooseMood(mood: Mood) {
    const next = formFromPreset(mood)
    setActiveMood(mood)
    setForm(next)
    void recommend(next)
  }

  function edit(patch: Partial<FormState>) {
    setActiveMood(null)
    setForm((current) => ({ ...current, ...patch }))
  }

  function toggleTaste(taste: Taste) {
    edit({
      tastes: form.tastes.includes(taste)
        ? form.tastes.filter((item) => item !== taste)
        : [...form.tastes, taste].slice(-4),
    })
  }

  function toggleDrink(style: DrinkStyle) {
    if (style === 'any') {
      edit({ drinkStyles: form.drinkStyles.includes('any') ? [] : ['any'] })
      return
    }
    const withoutAny = form.drinkStyles.filter((item) => item !== 'any')
    edit({
      drinkStyles: withoutAny.includes(style)
        ? withoutAny.filter((item) => item !== style)
        : [...withoutAny, style].slice(-4),
    })
  }

  function toggleFood(style: FoodStyle) {
    if (style === 'none') {
      edit({ foodStyles: form.foodStyles.includes('none') ? [] : ['none'] })
      return
    }
    const withoutNone = form.foodStyles.filter((item) => item !== 'none')
    edit({
      foodStyles: withoutNone.includes(style)
        ? withoutNone.filter((item) => item !== style)
        : [...withoutNone, style].slice(-3),
    })
  }

  function reset() {
    setForm(EMPTY_FORM)
    setActiveMood(null)
    setResult(null)
    setError(false)
  }

  function addToCart(item: AIRecommendationItem) {
    addItem({
      id: item.id,
      name: item.name,
      price: Number(item.price),
      imageUrl: item.image || item.imageUrl || undefined,
    })
    toast({ title: t('advisor.added'), description: item.name })
  }

  function addPair() {
    if (!result?.pairing) return
    addToCart(result.pairing.drink)
    addToCart(result.pairing.food)
  }

  const drinks = result?.drinks?.length ? result.drinks : []
  const foods = result?.food?.length ? result.food : []

  return (
    <section className="container px-4 py-12">
      <div className="overflow-hidden rounded-3xl border border-amber-200 bg-[#fffaf3] shadow-sm dark:border-amber-900/60 dark:bg-amber-950/20">
        <div className="border-b border-amber-200/80 px-5 py-6 dark:border-amber-900/60 md:px-8">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
            <Sparkles className="h-5 w-5" />
            <span className="text-sm font-semibold uppercase tracking-wide">{t('aiRecommendations')}</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold text-stone-900 dark:text-amber-50 md:text-3xl">
            {t('advisor.title')}
          </h2>
          <p className="mt-2 max-w-3xl text-stone-600 dark:text-amber-100/80">{t('advisor.subtitle')}</p>
        </div>

        <div className="space-y-6 px-5 py-6 md:px-8">
          <ChoiceGroup label={t('advisor.moodTitle')}>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
              {MOOD_ORDER.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => chooseMood(id)}
                  aria-pressed={activeMood === id}
                  className={moodClass(activeMood === id)}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="block text-sm font-semibold leading-tight">{t(`advisor.mood_${id}`)}</span>
                  <span className="block text-xs leading-snug opacity-80">{t(`advisor.mood_${id}_hint`)}</span>
                </button>
              ))}
            </div>
          </ChoiceGroup>

          <ChoiceGroup label={t('advisor.detailTitle')}>
            <div className="space-y-4">
              <ChipRow label={t('advisor.intent')}>
                {INTENT_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    active={form.intent === option}
                    onClick={() => edit({ intent: option })}
                  >
                    {t(`advisor.intent_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.taste')}>
                {TASTE_OPTIONS.map((option) => (
                  <Chip key={option} active={form.tastes.includes(option)} onClick={() => toggleTaste(option)}>
                    {t(`advisor.taste_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.drink')}>
                {DRINK_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    active={form.drinkStyles.includes(option)}
                    onClick={() => toggleDrink(option)}
                  >
                    {t(`advisor.style_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.strength')}>
                {STRENGTH_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    active={form.strength === option}
                    onClick={() => edit({ strength: form.strength === option ? undefined : option })}
                  >
                    {t(`advisor.strength_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.occasion')}>
                {OCCASION_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    active={form.occasion === option}
                    onClick={() => edit({ occasion: form.occasion === option ? undefined : option })}
                  >
                    {t(`advisor.occasion_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.food')}>
                {FOOD_OPTIONS.map((option) => (
                  <Chip key={option} active={form.foodStyles.includes(option)} onClick={() => toggleFood(option)}>
                    {t(`advisor.food_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
              <ChipRow label={t('advisor.budget')}>
                {BUDGET_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    active={form.budget === option}
                    onClick={() => edit({ budget: form.budget === option ? undefined : option })}
                  >
                    {t(`advisor.budget_${option}`)}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </ChoiceGroup>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => void recommend()} disabled={loading} className="sm:min-w-44">
              <Sparkles className="mr-2 h-4 w-4" />
              {loading ? t('advisor.searching') : t('advisor.find')}
            </Button>
            <Button type="button" variant="outline" onClick={reset}>
              {t('advisor.clear')}
            </Button>
          </div>
        </div>

        <div className="border-t border-amber-200/80 bg-white/70 px-5 py-6 dark:border-amber-900/60 dark:bg-transparent md:px-8">
          {!result && !loading && !error && (
            <p className="text-sm text-stone-500 dark:text-amber-100/70">{t('advisor.empty')}</p>
          )}
          {error && <p className="text-sm text-red-600">{t('advisor.error')}</p>}
          {loading && <p className="text-sm text-stone-500">{t('advisor.searching')}</p>}

          {result && !loading && (
            <div className="space-y-6">
              {result.relaxed && (
                <p className="rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-950 dark:bg-amber-900/40 dark:text-amber-50">
                  {t('advisor.relaxed')}
                </p>
              )}

              {result.pairing && (
                <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                      {t('advisor.pairing')}
                    </p>
                    <p className="mt-1 font-semibold text-stone-900 dark:text-amber-50">
                      {result.pairing.drink.name} + {result.pairing.food.name}
                    </p>
                    <p className="text-sm text-stone-600 dark:text-amber-100/80">
                      {t(`advisor.reason_${result.pairing.reasonKey}`)}
                    </p>
                  </div>
                  <Button type="button" onClick={addPair} variant="outline" className="shrink-0">
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    {t('advisor.addPair')}
                  </Button>
                </div>
              )}

              {drinks.length > 0 && (
                <ResultGrid title={t('advisor.drinks')} items={drinks} locale={locale} onAdd={addToCart} />
              )}
              {foods.length > 0 && (
                <ResultGrid title={t('advisor.foods')} items={foods} locale={locale} onAdd={addToCart} />
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function ResultGrid({
  title,
  items,
  locale,
  onAdd,
}: {
  title: string
  items: AIRecommendationItem[]
  locale: string
  onAdd: (item: AIRecommendationItem) => void
}) {
  const t = useTranslations('home')

  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const image = item.image || item.imageUrl
          return (
            <article key={item.id} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="relative h-36 bg-muted">
                {image ? (
                  <img src={image} alt={item.name} className="h-full w-full object-cover" />
                ) : null}
                <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-xs font-semibold text-amber-800">
                  {item.match ?? 0}% {t('advisor.match')}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h4 className="font-semibold">{item.name}</h4>
                {item.category?.name && (
                  <p className="text-xs text-muted-foreground">{item.category.name}</p>
                )}
                {item.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                )}
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
                  {(item.reasonKeys ?? []).map((key) => t(`advisor.reason_${key}`)).join(' · ')}
                </p>
                <p className="mt-3 text-lg font-bold text-amber-700 dark:text-amber-300">
                  {Math.round(Number(item.price)).toLocaleString(locale)} ₸
                </p>
                <div className="mt-auto flex gap-2 pt-3">
                  <Button type="button" size="sm" className="flex-1" onClick={() => onAdd(item)}>
                    {t('advisor.add')}
                  </Button>
                  <Button type="button" size="sm" variant="outline" asChild>
                    <Link href={`/${locale}/menu/${item.id}`}>{t('viewDetails')}</Link>
                  </Button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ChoiceGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-stone-800 dark:text-amber-50">{label}</legend>
      {children}
    </fieldset>
  )
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 md:grid-cols-[140px_1fr] md:items-start">
      <span className="pt-1 text-sm text-stone-500 dark:text-amber-100/70">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        active
          ? 'border-amber-700 bg-amber-700 text-white'
          : 'border-amber-200 bg-white text-stone-700 hover:border-amber-400 dark:border-amber-800 dark:bg-stone-950 dark:text-amber-50'
      }`}
    >
      {children}
    </button>
  )
}

function moodClass(active: boolean) {
  return `flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
    active
      ? 'border-amber-700 bg-amber-700 text-white'
      : 'border-amber-200 bg-white text-stone-800 hover:border-amber-400 dark:border-amber-800 dark:bg-stone-950 dark:text-amber-50'
  }`
}
