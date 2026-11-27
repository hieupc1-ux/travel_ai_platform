'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useRequireAuth } from '@/lib/useAuth'
import { Profile, profileApi, syncStoredUser } from '@/lib/profile'
import ProfileSidebar, { ProfileTab } from '@/components/profile/ProfileSidebar'
import ProfileInformation from '@/components/profile/ProfileInformation'
import TravelPreferences from '@/components/profile/TravelPreferences'

function ProfileContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useRequireAuth()

  const tab: ProfileTab = searchParams.get('tab') === 'preferences' ? 'preferences' : 'info'
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const notify = useCallback((text: string, type: 'success' | 'error') => {
    setToast({ text, type })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 3500)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    profileApi
      .get()
      .then((p) => !cancelled && setProfile(p))
      .catch((err) => !cancelled && setLoadError(err.message || 'Không thể tải hồ sơ'))
    return () => { cancelled = true }
  }, [user])

  const handleProfileChange = useCallback((p: Profile) => {
    setProfile(p)
    syncStoredUser(p)
  }, [])

  const changeTab = (next: ProfileTab) => {
    router.replace(next === 'info' ? '/dashboard/profile' : '/dashboard/profile?tab=preferences', { scroll: false })
  }

  if (authLoading || (!profile && !loadError)) {
    return (
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]" aria-busy="true">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    )
  }
  if (!user) return null

  if (loadError || !profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700" role="alert">{loadError}</p>
        <button onClick={() => window.location.reload()} className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
          Thử lại
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">Tài khoản</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Hồ sơ cá nhân</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <ProfileSidebar profile={profile} active={tab} onChange={changeTab} />

        <div className="min-w-0">
          {/* Both panels stay mounted so unsaved edits survive tab switches. */}
          <div hidden={tab !== 'info'} role="tabpanel">
            <ProfileInformation profile={profile} onChange={handleProfileChange} notify={notify} />
          </div>
          <div hidden={tab !== 'preferences'} role="tabpanel">
            <TravelPreferences profile={profile} onChange={handleProfileChange} notify={notify} />
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-4 right-4 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl sm:left-auto sm:right-6 sm:max-w-sm ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`}
        >
          {toast.text}
        </div>
      )}
    </div>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileContent />
    </Suspense>
  )
}
