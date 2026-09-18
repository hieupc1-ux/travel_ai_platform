'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const [user, setUser] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
    const userJson = typeof window !== 'undefined' ? localStorage.getItem('user') : null
    if (token && userJson) {
      try {
        const u = JSON.parse(userJson)
        setUser(u)
      } catch (err) {
        setUser(null)
      }
    } else {
      setUser(null)
    }
    setLoading(false)
  }, [])

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
    }
    setUser(null)
    router.push('/login')
  }

  return { user, loading, logout }
}
