import { z } from 'zod'
import {
  BUDGETS,
  DRINK_STYLES,
  FOOD_STYLES,
  INTENTS,
  MOODS,
  OCCASIONS,
  STRENGTHS,
  TASTES,
} from '@/lib/ai/prefs'

/**
 * Preferences for the menu advisor.
 * `taste`, `milk` and `strength` stay optional so older clients keep working.
 */

export const aiRecommendationSchema = z.object({
  taste: z.enum(['bitter', 'sweet']).optional(),
  milk: z.enum(['with_milk', 'black']).optional(),
  strength: z.enum(STRENGTHS).optional(),
  intent: z.enum(INTENTS).optional(),
  tastes: z.array(z.enum(TASTES)).max(4).optional(),
  drinkStyles: z.array(z.enum(DRINK_STYLES)).max(4).optional(),
  occasion: z.enum(OCCASIONS).optional(),
  foodStyles: z.array(z.enum(FOOD_STYLES)).max(3).optional(),
  budget: z.enum(BUDGETS).optional(),
  mood: z.enum(MOODS).optional(),
})

export type AIRecommendationDto = z.infer<typeof aiRecommendationSchema>

export interface AIRecommendationItemDto {
  id: string
  name: string
  description: string | null
  price: number
  image: string | null
  categoryId: string | null
  isActive: boolean
  category: { name: string; slug: string } | null
  kind: 'drink' | 'food'
  match: number
  reasonKeys: string[]
}

export interface AIRecommendationResponseDto {
  recommendations: AIRecommendationItemDto[]
  drinks: AIRecommendationItemDto[]
  food: AIRecommendationItemDto[]
  pairing: {
    drink: AIRecommendationItemDto
    food: AIRecommendationItemDto
    reasonKey: string
  } | null
  relaxed: boolean
}
