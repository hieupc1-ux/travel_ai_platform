'use client'

import Link from 'next/link';
import { useAuth } from '../../lib/useAuth';

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();

  if (loading) return <div>Loading...</div>;
  if (!user) return <div>Please <a href="/login" className="text-indigo-600">login</a></div>;

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Welcome, {user.fullName || user.email}</h1>
        <button onClick={logout} className="text-sm text-red-600">Logout</button>
      </div>

      <p className="mt-4 text-gray-600">This is your dashboard. Build itinerary here.</p>

      <div className="mt-6">
        <Link
          href="/dashboard/trips"
          className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500"
        >
          View My Trips
        </Link>
      </div>
    </div>
  );
}
