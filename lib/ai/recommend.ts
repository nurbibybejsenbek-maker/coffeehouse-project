import { resolvePreferences, type AdvisorPreferences, type Occasion, type Taste } from './prefs'

export interface RecommendableItem {
  id: string
  name: string
  description: string | null
  price: number | string
  image: string | null
  categoryId?: string
  isActive?: boolean
  category?: {
    id?: string
    name?: string
    slug?: string
    description?: string | null
  } | null
}

export interface ScoredRecommendation {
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

export interface Pairing {
  drink: ScoredRecommendation
  food: ScoredRecommendation
  reasonKey: string
}

export interface RecommendationResult {
  recommendations: ScoredRecommendation[]
  drinks: ScoredRecommendation[]
  food: ScoredRecommendation[]
  pairing: Pairing | null
  relaxed: boolean
}

interface Traits {
  id: string
  kind: 'drink' | 'food'
  family: 'coffee' | 'tea' | 'juice' | 'dessert' | 'pastry'
  tastes: Taste[]
  milk: 'with_milk' | 'black' | 'none'
  strength: 'strong' | 'medium' | 'light' | 'none'
  temperature: 'hot' | 'cold'
  caffeine: boolean
  occasions: Occasion[]
  foodStyles: Array<'pastry' | 'sweet' | 'chocolate' | 'creamy'>
  bucket: string
}

function rule(
  id: string,
  test: (name: string) => boolean,
  traits: Traits
) {
  return { id, test, traits: { ...traits, id } }
}

const RULES: Array<{ id: string; test: (name: string) => boolean; traits: Traits }> = [
  rule('ice-latte', (n) => n.includes('ice latte') || n.includes('айс'), {
    id: 'ice-latte',
    kind: 'drink',
    family: 'coffee',
    tastes: ['sweet', 'creamy'],
    milk: 'with_milk',
    strength: 'light',
    temperature: 'cold',
    caffeine: true,
    occasions: ['afternoon', 'social'],
    foodStyles: [],
    bucket: 'cold-coffee',
  }),
  rule('espresso', (n) => n.includes('эспрессо') || n.includes('espresso'), {
    id: 'espresso',
    kind: 'drink',
    family: 'coffee',
    tastes: ['bitter', 'classic'],
    milk: 'black',
    strength: 'strong',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning', 'afternoon'],
    foodStyles: [],
    bucket: 'black-hot',
  }),
  rule('americano', (n) => n.includes('американо') || n.includes('americano'), {
    id: 'americano',
    kind: 'drink',
    family: 'coffee',
    tastes: ['bitter', 'classic'],
    milk: 'black',
    strength: 'medium',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning'],
    foodStyles: [],
    bucket: 'black-hot',
  }),
  rule('cappuccino', (n) => n.includes('капучино') || n.includes('cappuccino'), {
    id: 'cappuccino',
    kind: 'drink',
    family: 'coffee',
    tastes: ['creamy', 'classic'],
    milk: 'with_milk',
    strength: 'medium',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning', 'social'],
    foodStyles: [],
    bucket: 'milk-hot',
  }),
  rule('mocha', (n) => n.includes('мокко') || n.includes('mocha'), {
    id: 'mocha',
    kind: 'drink',
    family: 'coffee',
    tastes: ['chocolate', 'sweet', 'creamy'],
    milk: 'with_milk',
    strength: 'medium',
    temperature: 'hot',
    caffeine: true,
    occasions: ['afternoon', 'evening'],
    foodStyles: [],
    bucket: 'milk-hot',
  }),
  rule('flat-white', (n) => n.includes('флэт') || n.includes('flat white'), {
    id: 'flat-white',
    kind: 'drink',
    family: 'coffee',
    tastes: ['classic', 'creamy', 'bitter'],
    milk: 'with_milk',
    strength: 'strong',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning'],
    foodStyles: [],
    bucket: 'milk-hot',
  }),
  rule('macchiato', (n) => n.includes('макиато') || n.includes('macchiato'), {
    id: 'macchiato',
    kind: 'drink',
    family: 'coffee',
    tastes: ['bitter', 'classic'],
    milk: 'with_milk',
    strength: 'strong',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning'],
    foodStyles: [],
    bucket: 'milk-hot',
  }),
  rule('cold-brew', (n) => n.includes('брю') || n.includes('cold brew') || n.includes('холодн'), {
    id: 'cold-brew',
    kind: 'drink',
    family: 'coffee',
    tastes: ['bitter', 'classic'],
    milk: 'black',
    strength: 'medium',
    temperature: 'cold',
    caffeine: true,
    occasions: ['afternoon', 'social'],
    foodStyles: [],
    bucket: 'cold-coffee',
  }),
  rule('latte', (n) => n.includes('латте') || n.includes('latte'), {
    id: 'latte',
    kind: 'drink',
    family: 'coffee',
    tastes: ['creamy', 'sweet'],
    milk: 'with_milk',
    strength: 'light',
    temperature: 'hot',
    caffeine: true,
    occasions: ['afternoon', 'social'],
    foodStyles: [],
    bucket: 'milk-hot',
  }),
  rule('green-tea', (n) => n.includes('жасыл'), {
    id: 'green-tea',
    kind: 'drink',
    family: 'tea',
    tastes: ['classic'],
    milk: 'none',
    strength: 'light',
    temperature: 'hot',
    caffeine: true,
    occasions: ['afternoon'],
    foodStyles: [],
    bucket: 'tea',
  }),
  rule('black-tea', (n) => n.includes('қара шай') || n.includes('кара шай'), {
    id: 'black-tea',
    kind: 'drink',
    family: 'tea',
    tastes: ['classic', 'bitter'],
    milk: 'none',
    strength: 'medium',
    temperature: 'hot',
    caffeine: true,
    occasions: ['morning', 'afternoon'],
    foodStyles: [],
    bucket: 'tea',
  }),
  rule('iced-tea', (n) => n.includes('салқын шай') || n.includes('iced tea'), {
    id: 'iced-tea',
    kind: 'drink',
    family: 'tea',
    tastes: ['fruity', 'classic'],
    milk: 'none',
    strength: 'light',
    temperature: 'cold',
    caffeine: true,
    occasions: ['afternoon', 'social'],
    foodStyles: [],
    bucket: 'tea',
  }),
  rule('orange', (n) => n.includes('апельсин') || n.includes('orange'), {
    id: 'orange',
    kind: 'drink',
    family: 'juice',
    tastes: ['fruity', 'sweet', 'sour'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: false,
    occasions: ['morning'],
    foodStyles: [],
    bucket: 'juice',
  }),
  rule('lemonade', (n) => n.includes('лимон') || n.includes('lemonade'), {
    id: 'lemonade',
    kind: 'drink',
    family: 'juice',
    tastes: ['sour', 'fruity'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: false,
    occasions: ['afternoon', 'social'],
    foodStyles: [],
    bucket: 'juice',
  }),
  rule('smoothie', (n) => n.includes('смузи') || n.includes('smoothie'), {
    id: 'smoothie',
    kind: 'drink',
    family: 'juice',
    tastes: ['fruity', 'sweet', 'creamy'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: false,
    occasions: ['afternoon'],
    foodStyles: [],
    bucket: 'juice',
  }),
  rule('cheesecake', (n) => n.includes('чизкейк') || n.includes('cheesecake'), {
    id: 'cheesecake',
    kind: 'food',
    family: 'dessert',
    tastes: ['creamy', 'sweet'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: false,
    occasions: ['afternoon', 'evening', 'social'],
    foodStyles: ['creamy', 'sweet'],
    bucket: 'creamy',
  }),
  rule('chocolate-cake', (n) => n.includes('шоколад') || n.includes('chocolate'), {
    id: 'chocolate-cake',
    kind: 'food',
    family: 'dessert',
    tastes: ['chocolate', 'sweet'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: false,
    occasions: ['afternoon', 'evening'],
    foodStyles: ['chocolate', 'sweet'],
    bucket: 'chocolate',
  }),
  rule('tiramisu', (n) => n.includes('тирамису') || n.includes('tiramisu'), {
    id: 'tiramisu',
    kind: 'food',
    family: 'dessert',
    tastes: ['creamy', 'sweet', 'classic'],
    milk: 'none',
    strength: 'none',
    temperature: 'cold',
    caffeine: true,
    occasions: ['evening', 'social'],
    foodStyles: ['creamy', 'sweet'],
    bucket: 'creamy',
  }),
  rule('croissant', (n) => n.includes('круассан') || n.includes('croissant'), {
    id: 'croissant',
    kind: 'food',
    family: 'pastry',
    tastes: ['classic'],
    milk: 'none',
    strength: 'none',
    temperature: 'hot',
    caffeine: false,
    occasions: ['morning'],
    foodStyles: ['pastry'],
    bucket: 'pastry',
  }),
  rule('muffin', (n) => n.includes('маффин') || n.includes('muffin'), {
    id: 'muffin',
    kind: 'food',
    family: 'pastry',
    tastes: ['sweet'],
    milk: 'none',
    strength: 'none',
    temperature: 'hot',
    caffeine: false,
    occasions: ['morning', 'afternoon'],
    foodStyles: ['pastry', 'sweet'],
    bucket: 'sweet',
  }),
]

function fallbackTraits(item: RecommendableItem): Traits {
  const slug = item.category?.slug || ''
  const name = item.name.toLowerCase()
  if (slug === 'desserts' || slug === 'dessert') {
    return {
      id: `food:${name}`,
      kind: 'food',
      family: 'dessert',
      tastes: ['sweet'],
      milk: 'none',
      strength: 'none',
      temperature: 'cold',
      caffeine: false,
      occasions: ['afternoon'],
      foodStyles: ['sweet'],
      bucket: 'sweet',
    }
  }
  if (slug === 'drinks') {
    const tea = name.includes('шай') || name.includes('tea')
    return {
      id: `drink:${name}`,
      kind: 'drink',
      family: tea ? 'tea' : 'juice',
      tastes: tea ? ['classic'] : ['fruity'],
      milk: 'none',
      strength: tea ? 'light' : 'none',
      temperature: name.includes('салқын') || name.includes('cold') ? 'cold' : tea ? 'hot' : 'cold',
      caffeine: tea,
      occasions: ['afternoon'],
      foodStyles: [],
      bucket: tea ? 'tea' : 'juice',
    }
  }
  return {
    id: `coffee:${name}`,
    kind: 'drink',
    family: 'coffee',
    tastes: ['classic'],
    milk: 'black',
    strength: 'medium',
    temperature: name.includes('ice') || name.includes('cold') || name.includes('салқын') ? 'cold' : 'hot',
    caffeine: true,
    occasions: ['afternoon'],
    foodStyles: [],
    bucket: 'black-hot',
  }
}

function traitsFor(item: RecommendableItem): Traits {
  const name = item.name.toLowerCase()
  return RULES.find((entry) => entry.test(name))?.traits ?? fallbackTraits(item)
}

function styleMatches(traits: Traits, style: ResolvedStyle): boolean {
  if (style === 'hot_coffee') return traits.family === 'coffee' && traits.temperature === 'hot'
  if (style === 'cold_coffee') return traits.family === 'coffee' && traits.temperature === 'cold'
  if (style === 'with_milk') return traits.milk === 'with_milk'
  if (style === 'black') return traits.family === 'coffee' && traits.milk === 'black'
  if (style === 'tea') return traits.family === 'tea'
  return traits.family === 'juice'
}

type ResolvedStyle = ReturnType<typeof resolvePreferences>['drinkStyles'][number]

function toMatch(score: number) {
  return Math.max(46, Math.min(96, Math.round(38 + score * 0.48)))
}

function prefersLocalName(name: string) {
  return /[а-яәіңғүұқөһ]/i.test(name) ? 1 : 0
}

interface Scored extends ScoredRecommendation {
  score: number
  traits: Traits
}

function scoreItem(item: RecommendableItem, prefs: ReturnType<typeof resolvePreferences>): Scored {
  const traits = traitsFor(item)
  const price = Number(item.price) || 0
  let score = 28
  const reasons: string[] = []

  const foodHits =
    traits.kind === 'food'
      ? prefs.foodStyles.filter((style) => traits.foodStyles.includes(style))
      : []

  if (prefs.tastes.length > 0) {
    const hits = prefs.tastes.filter((taste) => traits.tastes.includes(taste))
    if (hits.length > 0) {
      score += 16 + (hits.length - 1) * 6
      hits.slice(0, 2).forEach((taste) => reasons.push(`taste_${taste}`))
    } else if (foodHits.length === 0) {
      score -= 14
    }
  }

  if (traits.kind === 'drink' && prefs.drinkStyles.length > 0) {
    const families = prefs.drinkStyles.filter((style) => style !== 'with_milk' && style !== 'black')
    const milk = prefs.drinkStyles.filter((style) => style === 'with_milk' || style === 'black')
    if (families.length > 0) {
      const hits = families.filter((style) => styleMatches(traits, style))
      if (hits.length > 0) {
        score += 22
        hits.slice(0, 2).forEach((style) => reasons.push(`style_${style}`))
      } else score -= 24
    }
    if (milk.length > 0) {
      const hits = milk.filter((style) => styleMatches(traits, style))
      if (hits.length > 0) {
        score += 18
        hits.slice(0, 1).forEach((style) => reasons.push(`style_${style}`))
      } else score -= 48
    }
  }

  if (traits.kind === 'drink' && prefs.strength) {
    if (prefs.strength === 'none') {
      if (!traits.caffeine) {
        score += 18
        reasons.push('strength_none')
      } else {
        score -= traits.family === 'coffee' ? 34 : 24
      }
    } else if (traits.strength === prefs.strength) {
      score += 16
      reasons.push(`strength_${prefs.strength}`)
    } else if (
      (prefs.strength === 'strong' && traits.strength === 'light') ||
      (prefs.strength === 'light' && traits.strength === 'strong')
    ) {
      score -= 12
    }
  }

  if (prefs.occasion && traits.occasions.includes(prefs.occasion)) {
    score += 10
    reasons.push(`occasion_${prefs.occasion}`)
  }

  if (traits.kind === 'food' && prefs.foodStyles.length > 0) {
    if (foodHits.length > 0) {
      score += 28 + (foodHits.length - 1) * 6
      foodHits.slice(0, 2).forEach((style) => reasons.push(`food_${style}`))
    } else {
      score -= 12
    }
  }

  if (prefs.budget === 'low') {
    if (price <= 1000) {
      score += 12
      reasons.push('budget')
    } else score -= 20
  } else if (prefs.budget === 'mid') {
    if (price <= 2000) score += 6
    else score -= 16
  }

  if (prefs.intent === 'food' && traits.kind === 'drink') score -= 40
  if (prefs.skipFood && traits.kind === 'food') score -= 40

  const category = item.category
    ? { name: item.category.name || '', slug: item.category.slug || '' }
    : null

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    price,
    image: item.image,
    categoryId: item.categoryId ?? null,
    isActive: item.isActive !== false,
    category,
    kind: traits.kind,
    match: toMatch(score),
    reasonKeys: reasons.slice(0, 3),
    score,
    traits,
  }
}

function takeDiverse(pool: Scored[], buckets: string[], count: number) {
  if (count <= 0) return []
  const picked: Scored[] = []
  for (const bucket of buckets) {
    const found = pool.find((item) => item.traits.bucket === bucket && !picked.some((chosen) => chosen.traits.id === item.traits.id))
    if (found) picked.push(found)
    if (picked.length >= count) return picked
  }
  for (const item of pool) {
    if (picked.length >= count) break
    if (!picked.some((chosen) => chosen.traits.id === item.traits.id)) picked.push(item)
  }
  return picked
}

function takeRanked(pool: Scored[], count: number) {
  if (count <= 0) return []
  const strong = pool.filter((item) => item.score >= 70)
  const near = pool.filter((item) => item.score >= 58 && !strong.includes(item))
  const source = strong.length > 0 || near.length > 0
    ? [...strong, ...near]
    : pool.filter((item) => item.score >= 46).slice(0, 2)
  const picked: Scored[] = []
  for (const item of source) {
    if (picked.some((chosen) => chosen.traits.id === item.traits.id)) continue
    picked.push(item)
    if (picked.length >= count) break
  }
  return picked
}

function sortPool(items: Scored[]) {
  return [...items].sort((a, b) => b.score - a.score || prefersLocalName(b.name) - prefersLocalName(a.name))
}

function pairReason(drinkItem: Scored, foodItem: Scored) {
  if (drinkItem.traits.tastes.includes('chocolate') && foodItem.traits.foodStyles.includes('chocolate')) {
    return 'pair_chocolate'
  }
  if (foodItem.traits.id === 'tiramisu' && drinkItem.traits.family === 'coffee') return 'pair_tiramisu'
  if (
    foodItem.traits.foodStyles.includes('pastry') &&
    drinkItem.traits.occasions.includes('morning') &&
    (drinkItem.traits.family === 'coffee' || drinkItem.traits.family === 'tea')
  ) {
    return 'pair_morning'
  }
  if (drinkItem.traits.family === 'tea' && foodItem.traits.foodStyles.includes('pastry')) return 'pair_tea'
  if (drinkItem.traits.temperature === 'cold') return 'pair_cold'
  if (drinkItem.traits.tastes.some((taste) => foodItem.traits.tastes.includes(taste))) return 'pair_taste'
  return 'pair_general'
}

function pairScore(drinkItem: Scored, foodItem: Scored) {
  let score = 0
  if (drinkItem.traits.tastes.some((taste) => foodItem.traits.tastes.includes(taste))) score += 3
  if (drinkItem.traits.occasions.some((occasion) => foodItem.traits.occasions.includes(occasion))) score += 2
  if (foodItem.traits.id === 'tiramisu' && drinkItem.traits.family === 'coffee') score += 3
  if (drinkItem.traits.tastes.includes('chocolate') && foodItem.traits.foodStyles.includes('chocolate')) score += 3
  if (foodItem.traits.foodStyles.includes('pastry') && drinkItem.traits.occasions.includes('morning')) score += 2
  return score
}

function present(item: Scored, fallbackReason = 'close'): ScoredRecommendation {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    price: item.price,
    image: item.image,
    categoryId: item.categoryId,
    isActive: item.isActive,
    category: item.category,
    kind: item.kind,
    match: item.match,
    reasonKeys: item.reasonKeys.length > 0 ? item.reasonKeys : [fallbackReason],
  }
}

export function recommendMenu(items: RecommendableItem[], input: AdvisorPreferences): RecommendationResult {
  const prefs = resolvePreferences(input)
  const active = items.filter((item) => item.isActive !== false)
  const scored = sortPool(active.map((item) => scoreItem(item, prefs)))

  const drinkPool = scored.filter((item) => item.kind === 'drink')
  const foodPool = scored.filter((item) => item.kind === 'food')

  const drinkCount = prefs.intent === 'food' ? 0 : prefs.intent === 'drink' ? 6 : 4
  const foodCount = prefs.skipFood || prefs.intent === 'drink' ? 0 : prefs.intent === 'food' ? 4 : 3

  const drinkPick = prefs.diverseDrinks
    ? takeDiverse(drinkPool, ['black-hot', 'milk-hot', 'cold-coffee', 'tea', 'juice'], drinkCount)
    : takeRanked(drinkPool, drinkCount)
  const foodPick = prefs.diverseFood
    ? takeDiverse(foodPool, ['pastry', 'chocolate', 'creamy', 'sweet'], foodCount)
    : takeRanked(foodPool, foodCount)

  const drinks = drinkPick.map((item) => present(item, prefs.diverseDrinks ? 'variety' : 'close'))
  const food = foodPick.map((item) => present(item, prefs.diverseFood ? 'variety' : 'close'))

  let pairing: Pairing | null = null
  if (drinks.length > 0 && food.length > 0) {
    const drinkById = new Map(sortPool(drinkPool).map((item) => [item.id, item]))
    const foodById = new Map(sortPool(foodPool).map((item) => [item.id, item]))
    let best: { drink: Scored; food: Scored; score: number } | null = null
    for (const drinkItem of drinks) {
      for (const foodItem of food) {
        const left = drinkById.get(drinkItem.id)
        const right = foodById.get(foodItem.id)
        if (!left || !right) continue
        const score = pairScore(left, right)
        if (!best || score > best.score) best = { drink: left, food: right, score }
      }
    }
    if (best) {
      pairing = {
        drink: present(best.drink),
        food: present(best.food),
        reasonKey: pairReason(best.drink, best.food),
      }
    }
  }

  const shown = [...drinks, ...food]
  const narrowed = !prefs.diverseDrinks || (foodCount > 0 && !prefs.diverseFood)
  const relaxed = narrowed && shown.length > 0 && shown.every((item) => item.match < 70)

  return {
    recommendations: shown.slice(0, 8),
    drinks,
    food,
    pairing,
    relaxed,
  }
}
