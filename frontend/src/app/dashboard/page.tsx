'use client'

import Link from 'next/link'
import { useRequireAuth } from '@/lib/useAuth'

export default function DashboardPage() {
  const { user, loading } = useRequireAuth()

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    )
  }

  // useRequireAuth đang redirect, giữ spinner trong lúc chờ navigation
  if (!user) return null

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Xin chào, {user.fullName || user.email} 👋</h1>
      </div>

      <p className="mt-4 text-gray-600">Chào mừng đến với Travel AI. Hãy lập kế hoạch hoặc xem lại các chuyến đi của bạn.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/plan"
          className="flex flex-col rounded-2xl border border-indigo-100 bg-indigo-50 p-6 transition hover:bg-indigo-100"
        >
          <span className="text-3xl">✨</span>
          <h2 className="mt-4 text-lg font-semibold text-indigo-900">Lập kế hoạch mới</h2>
          <p className="mt-2 text-sm text-indigo-700">AI tự động tạo lịch trình cá nhân hoá theo ngân sách.</p>
        </Link>

        <Link
          href="/dashboard/trips"
          className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
        >
          <span className="text-3xl">📋</span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Chuyến đi của tôi</h2>
          <p className="mt-2 text-sm text-slate-500">Xem lại và quản lý các lịch trình đã lưu.</p>
        </Link>
      </div>
    </div>
  )
}
