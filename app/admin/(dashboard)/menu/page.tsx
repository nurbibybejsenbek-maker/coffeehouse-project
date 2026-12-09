"use client"

import { useState, useEffect, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { menuApi } from '@/lib/api-client'
import { toast } from '@/hooks/use-toast'
import { Plus, Edit, Trash2, Package } from 'lucide-react'

interface MenuItem {
  id: string
  name: string
  description: string | null
  price: number
  image: string | null
  category: {
    id: string
    name: string
    slug: string
  }
  isActive: boolean
}

interface Category {
  id: string
  name: string
  slug: string
}

export default function AdminMenuPage() {
  const t = useTranslations('admin.menu')
  const tCommon = useTranslations('admin.common')
  const tActions = useTranslations('admin.actions')
  
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    discountPercent: '0',
    image: '',
    categoryId: '',
    isActive: true,
    inStock: true,
  })
  const [categoryName, setCategoryName] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/menu')
      if (!response.ok) throw new Error('Failed to load menu')
      const menuItems = await response.json()
      const categoryResponse = await fetch('/api/admin/categories')
      const categoryData = categoryResponse.ok ? await categoryResponse.json() : []
      
      setItems(menuItems)
      setCategories(categoryData)
    } catch (error) {
      console.error('Error loading menu:', error)
      toast({
        title: tCommon('error'),
        description: 'Мәзірді жүктеу сәтсіз аяқталды',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [tCommon])

  function openAddDialog() {
    if (categories.length === 0) {
      toast({
        title: tCommon('error'),
        description: 'Категориялар жоқ. Алдымен категорияларды құрыңыз.',
        variant: 'destructive',
      })
      return
    }
    setEditingItem(null)
    setFormData({
      name: '',
      description: '',
      price: '',
      discountPercent: '0',
      image: '',
      categoryId: categories[0]?.id || '',
      isActive: true,
      inStock: true,
    })
    setIsDialogOpen(true)
  }

  function openEditDialog(item: MenuItem) {
    setEditingItem(item)
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      discountPercent: String((item as MenuItem & { discountPercent?: number }).discountPercent || 0),
      image: item.image || '',
      categoryId: item.category.id,
      isActive: item.isActive,
      inStock: (item as MenuItem & { inStock?: boolean }).inStock !== false,
    })
    setIsDialogOpen(true)
  }

  async function toggleActive(item: MenuItem) {
    const response = await fetch(`/api/menu/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    })
    if (!response.ok) {
      toast({ title: tCommon('error'), description: 'Позиция күйі өзгермеді', variant: 'destructive' })
      return
    }
    toast({
      title: item.isActive ? 'Уақытша өшірілді' : 'Қайта қосылды',
      description: item.name,
    })
    loadData()
  }

  async function createCategory(event: React.FormEvent) {
    event.preventDefault()
    const response = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: categoryName }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
      toast({
        title: tCommon('error'),
        description: body.message || 'Категория қосылмады',
        variant: 'destructive',
      })
      return
    }
    setCategoryName('')
    toast({ title: tCommon('success'), description: 'Категория қосылды' })
    loadData()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const data = {
        name: formData.name,
        description: formData.description || undefined,
        price: parseFloat(formData.price),
        discountPercent: Number(formData.discountPercent) || 0,
        image: formData.image || undefined,
        categoryId: formData.categoryId,
        isActive: formData.isActive,
        inStock: formData.inStock,
      }

      const response = await fetch(editingItem ? `/api/menu/${editingItem.id}` : '/api/menu', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body.message || body.error || 'Мәзір элементін сақтау сәтсіз аяқталды')
      }
      toast({
        title: tCommon('success'),
        description: editingItem ? 'Мәзір элементі жаңартылды' : 'Мәзір элементі құрылды',
      })
      setIsDialogOpen(false)
      loadData()
    } catch (error: any) {
      toast({
        title: tCommon('error'),
        description: error.message || 'Мәзір элементін сақтау сәтсіз аяқталды',
        variant: 'destructive',
      })
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(t('delete') + '?')) return

    try {
      const response = await fetch(`/api/menu/${id}`, { method: 'DELETE' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.message || 'Мәзір элементін жою сәтсіз аяқталды')
      toast({
        title: tCommon('success'),
        description: body.deactivated
          ? 'Тауар тапсырыстарда бар, сондықтан мәзірден жасырылды'
          : 'Мәзір элементі жойылды',
      })
      loadData()
    } catch (error: any) {
      toast({
        title: tCommon('error'),
        description: error.message || 'Мәзір элементін жою сәтсіз аяқталды',
        variant: 'destructive',
      })
    }
  }

  if (loading) {
    return <div className="text-center py-8">{tCommon('loading')}</div>
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-bold">{t('title')}</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="mr-2 h-4 w-4" />
              {t('add')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingItem ? t('edit') : t('add')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">{t('name')} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">{t('description')}</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">{t('price')} (₸) *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="discount">Жеңілдік %</Label>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    max="90"
                    value={formData.discountPercent}
                    onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="categoryId">{t('category')} *</Label>
                  <Select
                    value={formData.categoryId}
                    onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('category')} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="image">{t('image')}</Label>
                <Input
                  id="image"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded"
                />
                <Label htmlFor="isActive">{t('active')}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="inStock"
                  checked={formData.inStock}
                  onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                  className="rounded"
                />
                <Label htmlFor="inStock">Қорда бар</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {tActions('cancel')}
                </Button>
                <Button type="submit">{editingItem ? tActions('update') : tActions('create')}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <form onSubmit={createCategory} className="flex gap-2 max-w-md">
        <Input
          value={categoryName}
          onChange={(event) => setCategoryName(event.target.value)}
          placeholder="Жаңа категория аты"
          required
        />
        <Button type="submit" variant="outline">Категория қосу</Button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <Card key={item.id} className={item.isActive ? '' : 'opacity-60'}>
            {item.image && (
              <div className="relative h-48 w-full">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-48 object-cover rounded-t-lg"
                />
              </div>
            )}
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>{item.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{item.category.name}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${item.isActive ? 'bg-primary/10' : 'bg-muted'}`}>
                  {item.isActive ? 'Мәзірде' : 'Уақытша өшірулі'}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {item.description}
              </p>
              <div className="flex justify-between items-center">
                <p className="text-lg font-bold">
                {item.price.toFixed(0)} ₸
                {Number((item as MenuItem & { discountPercent?: number }).discountPercent) > 0 && (
                  <span className="ml-2 text-sm text-primary">
                    -{(item as MenuItem & { discountPercent?: number }).discountPercent}%
                  </span>
                )}
              </p>
              <p className="text-xs mt-1">{(item as MenuItem & { inStock?: boolean }).inStock === false ? 'Қорда жоқ' : 'Қорда бар'}</p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleActive(item)}
                  >
                    {item.isActive ? 'Өшіру' : 'Қосу'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(item)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {items.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t('noItems')}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
