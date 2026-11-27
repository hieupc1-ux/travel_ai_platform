'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

// Set when the user explicitly logs out, so the protected page they were on does not
// bounce them to /login?next=<that page> (they chose to leave it).
let loggedOutManually = false

function readStoredUser() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
  const userJson = typeof window !== 'undefined' ? localStorage.getItem('user') : null
  if (token && userJson) {
    try {
      return JSON.parse(userJson)
    } catch (err) {
      return null
    }
  }
  return null
}

export function useAuth() {
  const [user, setUser] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const stored = readStoredUser()
    if (stored) loggedOutManually = false
    setUser(stored)
    setLoading(false)

    // Re-read the cached user after login or when the profile page updates name/avatar.
    const onUserUpdated = () => {
      const u = readStoredUser()
      if (u) loggedOutManually = false
      setUser(u)
    }
    window.addEventListener('auth:user-updated', onUserUpdated)
    return () => window.removeEventListener('auth:user-updated', onUserUpdated)
  }, [])

  const logout = useCallback(() => {
    loggedOutManually = true
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
    }
    setUser(null)
    router.push('/login')
  }, [router])

  return { user, loading, logout }
}

/**
 * Hook dùng cho các trang yêu cầu đăng nhập.
 * Chưa đăng nhập → chuyển tới /login kèm ?next=<trang hiện tại> để quay lại sau khi đăng nhập.
 * Dùng router.replace để không tạo history entry thừa.
 */
export function useRequireAuth(redirectTo = '/login') {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (loading || user) return
    if (loggedOutManually) {
      router.replace(redirectTo)
      return
    }
    const search = typeof window !== 'undefined' ? window.location.search : ''
    router.replace(`${redirectTo}?next=${encodeURIComponent(pathname + search)}`)
  }, [user, loading, redirectTo, router, pathname])

  return { user, loading, logout }
}
