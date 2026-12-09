"use client"

import { useState, useEffect } from 'react'
import { signIn, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from '@/hooks/use-toast'
import { isBackOffice } from '@/lib/roles'

export default function AdminLoginPage() {
  const t = useTranslations('admin')
  const router = useRouter()
  const { data: session, status } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // Redirect if already authenticated
  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      const userRole = (session.user as any).role
      if (isBackOffice(userRole)) {
        router.push('/admin')
      }
    }
  }, [session, status, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        toast({
          title: t('common.error'),
          description: 'Email немесе құпия сөз дұрыс емес',
          variant: 'destructive',
        })
      } else {
        window.location.assign('/admin')
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: 'Кіру сәтсіз аяқталды',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-stone-950 text-stone-100 md:grid-cols-2">
      <div className="flex flex-col justify-between p-10">
        <p className="text-xs uppercase tracking-widest text-amber-400">CoffeeHouse</p>
        <div>
          <h1 className="text-4xl font-bold">Басқару сайты</h1>
          <p className="mt-4 max-w-md text-stone-300">
            Қызметкер, мәзір, тапсырыс, төлем, брон, үстел, қойма және қаржы. Бұл клиент сайты емес.
          </p>
        </div>
        <a href="/kk" className="text-sm text-stone-400 hover:text-white">Клиент сайтына өту</a>
      </div>
      <div className="flex items-center justify-center bg-stone-50 p-6 text-stone-900">
      <Card className="w-full max-w-md border-stone-200">
        <CardHeader>
          <CardTitle>Қызметкер кіруі</CardTitle>
          <CardDescription>Басқару сайтына тек кофейня қызметкері кіреді</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@coffeehouse.kz"
              />
            </div>
            <div>
              <Label htmlFor="password">Құпия сөз</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Құпия сөзді енгізіңіз"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Кіруде...' : 'Кіру'}
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
