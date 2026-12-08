export const TASTES = ['bitter', 'sweet', 'sour', 'chocolate', 'creamy', 'classic', 'fruity'] as const
export const DRINK_STYLES = ['hot_coffee', 'cold_coffee', 'with_milk', 'black', 'tea', 'juice', 'any'] as const
export const STRENGTHS = ['strong', 'medium', 'light', 'none'] as const
export const OCCASIONS = ['morning', 'afternoon', 'evening', 'social'] as const
export const FOOD_STYLES = ['pastry', 'sweet', 'chocolate', 'creamy', 'none'] as const
export const INTENTS = ['drink', 'food', 'both', 'surprise'] as const
export const BUDGETS = ['low', 'mid', 'any'] as const
export const MOODS = ['morning', 'sweet_break', 'cold_light', 'cozy', 'no_coffee', 'classic'] as const

export type Taste = (typeof TASTES)[number]
export type DrinkStyle = (typeof DRINK_STYLES)[number]
export type Strength = (typeof STRENGTHS)[number]
export type Occasion = (typeof OCCASIONS)[number]
export type FoodStyle = (typeof FOOD_STYLES)[number]
export type Intent = (typeof INTENTS)[number]
export type Budget = (typeof BUDGETS)[number]
export type Mood = (typeof MOODS)[number]

export interface AdvisorPreferences {
  intent?: Intent
  tastes?: Taste[]
  drinkStyles?: DrinkStyle[]
  strength?: Strength
  occasion?: Occasion
  foodStyles?: FoodStyle[]
  budget?: Budget
  mood?: Mood
  /** Older clients: a single taste. */
  taste?: 'bitter' | 'sweet'
  /** Older clients: milk or black coffee. */
  milk?: 'with_milk' | 'black'
}

export interface ResolvedPreferences {
  intent: Intent
  tastes: Taste[]
  drinkStyles: Exclude<DrinkStyle, 'any'>[]
  strength?: Strength
  occasion?: Occasion
  foodStyles: Exclude<FoodStyle, 'none'>[]
  skipFood: boolean
  budget?: Budget
  diverseDrinks: boolean
  diverseFood: boolean
}

type Preset = Omit<AdvisorPreferences, 'mood' | 'taste' | 'milk'>

export const MOOD_PRESETS: Record<Mood, Preset> = {
  morning: {
    intent: 'both',
    tastes: ['classic'],
    drinkStyles: ['hot_coffee'],
    strength: 'strong',
    occasion: 'morning',
    foodStyles: ['pastry'],
    budget: 'mid',
  },
  sweet_break: {
    intent: 'both',
    tastes: ['sweet', 'chocolate'],
    drinkStyles: ['with_milk'],
    strength: 'light',
    occasion: 'afternoon',
    foodStyles: ['chocolate', 'sweet'],
  },
  cold_light: {
    intent: 'both',
    tastes: ['fruity'],
    drinkStyles: ['cold_coffee', 'juice'],
    strength: 'light',
    occasion: 'afternoon',
    foodStyles: ['pastry'],
  },
  cozy: {
    intent: 'both',
    tastes: ['creamy', 'sweet'],
    drinkStyles: ['hot_coffee', 'with_milk'],
    strength: 'medium',
    occasion: 'evening',
    foodStyles: ['creamy'],
  },
  no_coffee: {
    intent: 'both',
    tastes: ['fruity'],
    drinkStyles: ['tea', 'juice'],
    strength: 'none',
    occasion: 'afternoon',
    foodStyles: ['pastry', 'sweet'],
  },
  classic: {
    intent: 'drink',
    tastes: ['bitter', 'classic'],
    drinkStyles: ['hot_coffee', 'black'],
    strength: 'strong',
    occasion: 'morning',
    foodStyles: ['none'],
  },
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

export function resolvePreferences(input: AdvisorPreferences): ResolvedPreferences {
  const preset = input.mood ? MOOD_PRESETS[input.mood] : undefined
  const intent = input.intent ?? preset?.intent ?? 'surprise'

  const tastes = unique([
    ...(input.tastes ?? preset?.tastes ?? []),
    ...(input.taste === 'bitter' || input.taste === 'sweet' ? [input.taste] : []),
  ]) as Taste[]

  const rawStyles = input.drinkStyles ?? preset?.drinkStyles ?? []
  const drinkStyles = unique([
    ...rawStyles.filter((style) => style !== 'any'),
    ...(input.milk === 'with_milk' ? ['with_milk' as const] : []),
    ...(input.milk === 'black' ? ['black' as const] : []),
  ])

  const strength = input.strength ?? preset?.strength
  const occasion = input.occasion ?? preset?.occasion
  const budget = input.budget ?? preset?.budget
  const rawFood = input.foodStyles ?? preset?.foodStyles ?? []
  const skipFood = rawFood.includes('none') || intent === 'drink'
  const foodStyles = rawFood.filter((style): style is Exclude<FoodStyle, 'none'> => style !== 'none')

  const narrowedDrinks = tastes.length > 0 || drinkStyles.length > 0 || Boolean(strength)
  const narrowedFood = tastes.length > 0 || foodStyles.length > 0

  return {
    intent,
    tastes,
    drinkStyles,
    strength,
    occasion,
    foodStyles,
    skipFood: skipFood || intent === 'drink',
    budget: budget === 'any' ? undefined : budget,
    diverseDrinks: intent !== 'food' && !narrowedDrinks,
    diverseFood: intent !== 'drink' && !skipFood && !narrowedFood,
  }
}
