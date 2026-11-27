'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/useAuth'
import { Avatar } from '@/components/profile/AvatarUpload'

const NAV_LINKS_PUBLIC = [
  { label: 'Khám phá', href: '/explore' },
]

const NAV_LINKS_AUTH = [
  { label: 'Lập kế hoạch', href: '/dashboard/plan' },
  { label: 'Chuyến đi', href: '/dashboard/trips' },
]

function AccountMenu({ user, logout }: { user: any; logout: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const name = user.fullName || user.email

  // Close on route change, outside click and Escape.
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const itemClass =
    'block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100 focus:outline-none focus-visible:bg-slate-100'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full p-1 pr-2 transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <Avatar url={user.avatarUrl ?? null} name={name} size="h-8 w-8 text-sm" />
        <span className="hidden max-w-[140px] truncate text-sm font-medium text-slate-700 sm:block">{name}</span>
        <span aria-hidden className="text-xs text-slate-400">▾</span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
          <div className="border-b border-slate-100 px-3 py-2">
            <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <div className="pt-1.5">
            <Link role="menuitem" href="/dashboard/profile" className={itemClass}>Hồ sơ cá nhân</Link>
            <Link role="menuitem" href="/dashboard/profile?tab=preferences" className={itemClass}>Sở thích du lịch</Link>
            <button role="menuitem" type="button" onClick={logout} className={`${itemClass} text-red-600 hover:bg-red-50`}>
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user, loading, logout } = useAuth()
  const pathname = usePathname()

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  const linkClass = (href: string) =>
    [
      'rounded-lg px-3 py-2 text-sm font-medium transition',
      isActive(href)
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    ].join(' ')

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5">
        <Link
          href="/home"
          className="flex items-center gap-2 text-lg font-bold text-indigo-600 hover:text-indigo-500"
        >
          <span className="text-xl">✈️</span>
          Travel AI
        </Link>

        <div className="order-3 flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {NAV_LINKS_PUBLIC.map((link) => (
            <Link key={link.href} href={link.href} className={linkClass(link.href)}>
              {link.label}
            </Link>
          ))}
          {!loading && user && NAV_LINKS_AUTH.map((link) => (
            <Link key={link.href} href={link.href} className={`${linkClass(link.href)} whitespace-nowrap`}>
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          ) : user ? (
            <AccountMenu user={user} logout={logout} />
          ) : (
            <>
              <Link href="/login" className={linkClass('/login')}>Đăng nhập</Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
