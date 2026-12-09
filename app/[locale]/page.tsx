"use client"

import { useEffect, useState } from 'react'
import { HeroSection } from '@/components/hero-section'
import { FeaturedProducts } from '@/components/featured-products'
import { AiAdvisor } from '@/components/ai-advisor'
import { menuApi } from '@/lib/api-client'

export default function HomePage() {
  const [products, setProducts] = useState<any[]>([])

  useEffect(() => {
    async function loadData() {
      try {
        // Загружаем меню через API (будет видно в Network tab)
        const items = await menuApi.getMenu({})
        
        // Берем первые 6 товаров
        const featuredProducts = items.slice(0, 6).map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description || '',
          price: item.price,
          imageUrl: item.image || item.imageUrl || null,
          category: {
            name: item.category?.name || '',
          },
        }))
        
        setProducts(featuredProducts)
      } catch (error) {
        console.error('Error loading featured products:', error)
      }
    }

    loadData()
  }, [])

  return (
    <div className="flex flex-col">
      <HeroSection />
      <FeaturedProducts products={products} />
      <AiAdvisor />
    </div>
  )
}

