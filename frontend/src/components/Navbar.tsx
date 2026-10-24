'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/useAuth'

const NAV_LINKS_PUBLIC = [
  { label: 'Khám phá', href: '/explore' },
]

const NAV_LINKS_AUTH = [
  { label: 'Lập kế hoạch', href: '/dashboard/plan' },
  { label: 'Chuyến đi', href: '/dashboard/trips' },
]

export default function Navbar() {
  const { user, loading, logout } = useAuth()
  const pathname = usePathname()

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3">
        {/* Logo */}
        <Link
          href="/home"
          className="flex items-center gap-2 text-lg font-bold text-indigo-600 hover:text-indigo-500"
        >
          <span className="text-xl">✈️</span>
          Travel AI
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {NAV_LINKS_PUBLIC.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={[
                'rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive(link.href)
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              ].join(' ')}
            >
              {link.label}
            </Link>
          ))}

          {!loading && user && NAV_LINKS_AUTH.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={[
                'rounded-lg px-3 py-2 text-sm font-medium transition',
                isActive(link.href)
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              ].join(' ')}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Auth actions */}
        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          ) : user ? (
            <>
              <span className="hidden text-sm text-slate-500 sm:block">
                {user.fullName || user.email}
              </span>
              <button
                onClick={logout}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={[
                  'rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive('/login')
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100',
                ].join(' ')}
              >
                Đăng nhập
              </Link>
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

