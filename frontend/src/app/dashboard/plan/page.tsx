'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch } from '@/lib/api';
import { useRequireAuth } from '@/lib/useAuth';
import ItineraryTimeline from '@/components/ItineraryTimeline';

type TripResult = {
  id: string;
  title: string;
  destination: string;
  totalBudget?: number | string | null;
  days: Array<{
    id: string;
    dayNumber: number;
    activities: Array<{
      id: string;
      timeSlot: string;
      note?: string | null;
      estimatedCost?: number | string | null;
      place?: {
        name?: string | null;
        category?: string | null;
        imageUrl?: string | null;
      } | null;
    }>;
  }>;
};

const destinations = ['Vũng Tàu', 'Đà Lạt', 'Phan Thiết'];

export default function PlanPage() {
  const router = useRouter();
  const { user, loading } = useRequireAuth();

  const [form, setForm] = useState({ destination: destinations[0], days: '2', budget: '3000000', style: 'Cân bằng' });
  const [result, setResult] = useState<TripResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (!user) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const trip = await authFetch<TripResult>('/api/v1/trips/generate', {
        method: 'POST',
        body: JSON.stringify({
          destination: form.destination,
          days: Number(form.days),
          budget: Number(form.budget),
          style: form.style,
        }),
      });
      setResult(trip);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo lịch trình');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500">AI Planner</p>
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Tạo lịch trình cá nhân hóa</h1>
        <p className="mt-3 text-slate-600">AI sẽ chọn địa điểm thực tế, cân đối ngân sách và lưu lịch trình vào tài khoản của bạn.</p>
      </div>

      <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="grid gap-5 md:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Điểm đến
            <select value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal">
              {destinations.map((destination) => <option key={destination}>{destination}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Số ngày
            <input type="number" min="1" max="30" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Ngân sách (VNĐ)
            <input type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Phong cách
            <input value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} placeholder="Ẩm thực, thư giãn..." className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" />
          </label>
        </div>
        {error && <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <button disabled={generating} className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60">
          {generating ? 'AI đang tính toán ngân sách và chọn địa điểm...' : 'Tạo lịch trình'}
        </button>
      </form>

      {result && (
        <div className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">{result.destination}</p>
              <h2 className="text-2xl font-bold text-slate-900">{result.title}</h2>
            </div>
            <button onClick={() => router.push(`/dashboard/trips/${result.id}`)} className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">Mở chi tiết</button>
          </div>
          <ItineraryTimeline days={result.days} />
        </div>
      )}
    </div>
  );
}
