import './globals.css'
import 'leaflet/dist/leaflet.css'
import React from 'react'
import Navbar from '@/components/Navbar'

export const metadata = {
  title: 'Travel AI — Lập kế hoạch du lịch thông minh',
  description: 'AI-powered personalized travel planner',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-gray-900">
        <Navbar />
        <main className="mx-auto max-w-screen-2xl px-4 py-6">{children}</main>
      </body>
    </html>
  )
}
