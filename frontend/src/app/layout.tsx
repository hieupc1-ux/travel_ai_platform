import './globals.css'
import 'leaflet/dist/leaflet.css'
import React from 'react'

export const metadata = {
  title: 'My Travel Platform',
  description: 'Personalized travel planner',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <main className="container mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  )
}
