'use client'

import Link from 'next/link'
import { useAuth } from '@/lib/useAuth'

const FEATURES = [
  {
    icon: '🗺️',
    title: 'Khám phá địa điểm',
    description: 'Duyệt qua hàng trăm địa điểm du lịch, nhà hàng và quán cà phê được cập nhật liên tục.',
    href: '/explore',
    cta: 'Khám phá ngay',
    variant: 'outline' as const,
  },
  {
    icon: '✨',
    title: 'AI lập kế hoạch',
    description: 'Nhập điểm đến, số ngày và ngân sách — AI sẽ tự động tạo lịch trình tối ưu cho bạn.',
    href: '/dashboard/plan',
    cta: 'Lập kế hoạch',
    variant: 'primary' as const,
  },
  {
    icon: '📋',
    title: 'Quản lý chuyến đi',
    description: 'Lưu, xem lại và quản lý tất cả chuyến đi của bạn tại một nơi.',
    href: '/dashboard/trips',
    cta: 'Xem chuyến đi',
    variant: 'outline' as const,
  },
]

const DESTINATIONS = ['Vũng Tàu', 'Đà Lạt', 'Phan Thiết']

export default function HomePage() {
  const { user, loading } = useAuth()

  return (
    <div className="min-h-[calc(100vh-65px)]">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 px-8 py-16 text-white shadow-2xl shadow-indigo-500/20 md:px-14 md:py-24">
        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-200">
            AI-Powered Travel Planner
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
            Lên kế hoạch du lịch<br />
            <span className="text-amber-300">thông minh hơn</span>
          </h1>
          <p className="mt-6 text-lg text-indigo-100 md:text-xl">
            AI tự động chọn địa điểm, cân đối ngân sách và tạo lịch trình cá nhân hoá
            phù hợp với phong cách của bạn.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            {!loading && user ? (
              <>
                <Link
                  href="/dashboard/plan"
                  className="rounded-2xl bg-white px-7 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
                >
                  ✨ Lập kế hoạch ngay
                </Link>
                <Link
                  href="/dashboard/trips"
                  className="rounded-2xl border border-white/40 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Xem chuyến đi của tôi
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="rounded-2xl bg-white px-7 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
                >
                  Bắt đầu miễn phí
                </Link>
                <Link
                  href="/explore"
                  className="rounded-2xl border border-white/40 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Khám phá địa điểm
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-violet-500/20 blur-3xl" />
      </section>

      {/* Popular destinations */}
      <section className="mt-14">
        <h2 className="text-center text-2xl font-bold text-slate-900">
          Điểm đến phổ biến
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          Bộ dữ liệu địa điểm đã được cập nhật cho các tỉnh thành sau
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {DESTINATIONS.map((dest) => (
            <Link
              key={dest}
              href={`/explore?city=${encodeURIComponent(dest)}`}
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              📍 {dest}
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mt-14 grid gap-6 md:grid-cols-3">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="flex flex-col rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <span className="text-4xl">{feature.icon}</span>
            <h3 className="mt-5 text-xl font-bold text-slate-900">{feature.title}</h3>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-500">
              {feature.description}
            </p>
            <Link
              href={feature.href}
              className={[
                'mt-7 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition',
                feature.variant === 'primary'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-500'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100',
              ].join(' ')}
            >
              {feature.cta}
            </Link>
          </div>
        ))}
      </section>

      {/* CTA for non-logged-in */}
      {!loading && !user && (
        <section className="mt-14 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-10 text-center">
          <h2 className="text-2xl font-bold text-slate-900">Sẵn sàng lên đường?</h2>
          <p className="mt-3 text-sm text-slate-500">
            Tạo tài khoản miễn phí và để AI lên lịch trình cho chuyến đi tiếp theo của bạn.
          </p>
          <Link
            href="/register"
            className="mt-7 inline-flex items-center rounded-2xl bg-indigo-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
          >
            Tạo tài khoản ngay
          </Link>
        </section>
      )}
    </div>
  )
}

