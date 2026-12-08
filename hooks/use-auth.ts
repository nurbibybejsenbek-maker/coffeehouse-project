import { useState, useEffect, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { authApi } from '@/lib/api-client'

export const AUTH_CHANGED = 'coffeehouse-auth'

interface Customer {
  id: string
  firstName: string
  lastName?: string
  email: string
  phone: string
}

export function useAuth() {
  const pathname = usePathname()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)

  const checkAuth = useCallback(async () => {
    try {
      const data = await authApi.me()
      setCustomer(data.customer || null)
    } catch {
      setCustomer(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth, pathname])

  useEffect(() => {
    const onChange = () => {
      checkAuth()
    }
    window.addEventListener(AUTH_CHANGED, onChange)
    return () => window.removeEventListener(AUTH_CHANGED, onChange)
  }, [checkAuth])

  const logout = async () => {
    try {
      await authApi.logout()
      setCustomer(null)
      window.location.href = '/'
    } catch (error) {
      console.error('Logout error:', error)
    }
  }

  return {
    customer,
    loading,
    isAuthenticated: !!customer,
    logout,
    refresh: checkAuth,
  }
}
