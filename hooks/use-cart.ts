'use client'

import { useSyncExternalStore } from 'react'

export interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  imageUrl?: string
}

const CART_STORAGE_KEY = 'coffeehouse-cart'

let items: CartItem[] = []
let hydrated = false
const listeners = new Set<() => void>()

function normalize(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<CartItem>
  if (typeof item.id !== 'string' || typeof item.name !== 'string') return null
  const price = Number(item.price)
  const quantity = Number(item.quantity)
  if (!Number.isFinite(price) || price < 0) return null
  if (!Number.isFinite(quantity) || quantity <= 0) return null
  return {
    id: item.id,
    name: item.name,
    price,
    quantity: Math.floor(quantity),
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl ? item.imageUrl : undefined,
  }
}

function emit() {
  listeners.forEach((listener) => listener())
}

function readStorage() {
  if (typeof window === 'undefined') return
  hydrated = true
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY)
    const parsed = stored ? JSON.parse(stored) : []
    items = Array.isArray(parsed)
      ? parsed.map(normalize).filter((item): item is CartItem => item !== null)
      : []
  } catch {
    items = []
  }
}

function persist() {
  if (typeof window === 'undefined') return
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  emit()
}

function ensureLoaded() {
  if (!hydrated) readStorage()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (typeof window !== 'undefined' && !hydrated) {
    readStorage()
    queueMicrotask(emit)
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY) {
      readStorage()
      emit()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function getItems() {
  return items
}

function getHydrated() {
  return hydrated
}

function addItem(item: Omit<CartItem, 'quantity'>, quantity = 1) {
  ensureLoaded()
  const normalized = normalize({ ...item, quantity })
  if (!normalized) return
  const existing = items.find((entry) => entry.id === normalized.id)
  if (existing) {
    items = items.map((entry) =>
      entry.id === normalized.id
        ? { ...entry, quantity: entry.quantity + normalized.quantity, price: normalized.price }
        : entry
    )
  } else {
    items = [...items, normalized]
  }
  persist()
}

function removeItem(id: string) {
  ensureLoaded()
  items = items.filter((entry) => entry.id !== id)
  persist()
}

function updateQuantity(id: string, quantity: number) {
  ensureLoaded()
  if (quantity <= 0) {
    removeItem(id)
    return
  }
  items = items.map((entry) =>
    entry.id === id ? { ...entry, quantity: Math.floor(quantity) } : entry
  )
  persist()
}

function clearCart() {
  ensureLoaded()
  items = []
  persist()
}

export function useCart() {
  const currentItems = useSyncExternalStore(subscribe, getItems, () => [] as CartItem[])
  const isLoaded = useSyncExternalStore(subscribe, getHydrated, () => false)

  const itemCount = currentItems.reduce((sum, item) => sum + item.quantity, 0)
  const total = currentItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return {
    items: currentItems,
    itemCount,
    total,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    isLoaded,
  }
}
