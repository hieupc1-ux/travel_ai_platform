'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authFetch } from '@/lib/api';
import { useRequireAuth } from '@/lib/useAuth';

// ─── Types ──────────────────────────────────────────────────────────────────

interface TripResult {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  totalBudget?: number | string | null;
  days: Array<{
    id: string;
    dayNumber: number;
    activities: Array<{
      id: string;
      timeSlot: string;
      note?: string | null;
      estimatedCost?: number | string | null;
      place?: { name?: string | null; category?: string | null } | null;
    }>;
  }>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const AVAILABLE_DESTINATIONS = ['Vũng Tàu', 'Phan Thiết', 'Đà Lạt'];

function computeDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 0;
  return Math.max(1, Math.floor((e.getTime() - s.getTime()) / 86_400_000) + 1);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(date: string, n: number): string {
  if (!date) return '';
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function PlanPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useRequireAuth();

  const [cities, setCities] = useState<string[]>(AVAILABLE_DESTINATIONS);

  const [form, setForm] = useState({
    title: '',
    destination: '',
    startDate: today(),
    endDate: addDays(today(), 2),
    budget: '5000000',
    style: '',
  });

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  // Load city list from API (falls back to static list)
  useEffect(() => {
    authFetch<{ cities: string[]; categories: string[] }>('/api/v1/places/meta')
      .then((meta) => {
        if (meta?.cities?.length) setCities(meta.cities);
      })
      .catch(() => {/* keep static list */});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const days = computeDays(form.startDate, form.endDate);

  const set = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setError(null);
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  function validate(): boolean {
    const errs: Partial<Record<keyof typeof form, string>> = {};
    if (!form.title.trim()) errs.title = 'Vui lòng nhập tên chuyến đi';
    if (!form.destination) errs.destination = 'Vui lòng chọn điểm đến';
    if (!form.startDate) errs.startDate = 'Vui lòng chọn ngày bắt đầu';
    if (!form.endDate) errs.endDate = 'Vui lòng chọn ngày kết thúc';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      errs.endDate = 'Ngày kết thúc phải sau ngày bắt đầu';
    }
    const b = Number(form.budget);
    if (!form.budget || !Number.isFinite(b) || b <= 0) errs.budget = 'Vui lòng nhập ngân sách hợp lệ';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Submit ─────────────────────────────────────────────────────────────────
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setGenerating(true);
    setError(null);

    try {
      const numDays = computeDays(form.startDate, form.endDate);
      const trip = await authFetch<TripResult>('/api/v1/trips/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          destination: form.destination,
          start_date: new Date(form.startDate).toISOString(),
          end_date: new Date(form.endDate).toISOString(),
          days: numDays,
          budget: Number(form.budget),
          style: form.style.trim() || 'Cân bằng',
        }),
      });

      if (!trip?.id) throw new Error('Không thể tạo lịch trình');

      router.push(`/dashboard/trips/${trip.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo lịch trình. Vui lòng thử lại.');
    } finally {
      setGenerating(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (!user) return null;

  const inputCls = (field: keyof typeof form) =>
    `mt-1.5 w-full rounded-xl border px-4 py-3 text-sm font-normal outline-none transition focus:ring-2 focus:ring-indigo-500/30 ${
      fieldErrors[field]
        ? 'border-red-400 bg-red-50 focus:border-red-500'
        : 'border-slate-300 bg-white focus:border-indigo-500'
    }`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500">AI Planner</p>
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Tạo lịch trình cá nhân hóa</h1>
        <p className="mt-3 text-slate-500">
          AI sẽ chọn địa điểm thực tế, cân đối ngân sách và lưu lịch trình vào tài khoản của bạn.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8 space-y-5">

        {/* Row 1: Tên chuyến đi | Điểm đến */}
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-slate-700">
              Tên chuyến đi <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Ví dụ: Hà Nội 3 ngày 2 đêm"
              className={inputCls('title')}
            />
            {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Điểm đến <span className="text-red-500">*</span>
            </label>
            <select
              value={form.destination}
              onChange={(e) => set('destination', e.target.value)}
              className={inputCls('destination')}
            >
              <option value="" disabled>Chọn điểm đến...</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {fieldErrors.destination && <p className="mt-1 text-xs text-red-600">{fieldErrors.destination}</p>}
          </div>
        </div>

        {/* Row 2: Ngày bắt đầu | Ngày kết thúc */}
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-slate-700">
              Ngày bắt đầu <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={form.startDate}
              min={today()}
              onChange={(e) => {
                const val = e.target.value;
                set('startDate', val);
                // Push endDate if it's before new startDate
                if (form.endDate && form.endDate < val) {
                  setForm((prev) => ({ ...prev, startDate: val, endDate: addDays(val, 2) }));
                }
              }}
              className={inputCls('startDate')}
            />
            {fieldErrors.startDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.startDate}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">
                Ngày kết thúc <span className="text-red-500">*</span>
              </label>
              {days > 0 && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
                  {days} ngày
                </span>
              )}
            </div>
            <input
              type="date"
              value={form.endDate}
              min={form.startDate || today()}
              onChange={(e) => set('endDate', e.target.value)}
              className={inputCls('endDate')}
            />
            {fieldErrors.endDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.endDate}</p>}
          </div>
        </div>

        {/* Row 3: Ngân sách */}
        <div>
          <label className="text-sm font-semibold text-slate-700">
            Ngân sách dự kiến (VNĐ) <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              min="0"
              step="100000"
              value={form.budget}
              onChange={(e) => set('budget', e.target.value)}
              placeholder="5000000"
              className={inputCls('budget')}
            />
            {form.budget && Number(form.budget) > 0 && (
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(form.budget))}
              </span>
            )}
          </div>
          {fieldErrors.budget && <p className="mt-1 text-xs text-red-600">{fieldErrors.budget}</p>}
        </div>

        {/* Row 4: Phong cách du lịch */}
        <div>
          <label className="text-sm font-semibold text-slate-700">
            Phong cách du lịch{' '}
            <span className="font-normal text-slate-400">(tùy chọn)</span>
          </label>
          <textarea
            value={form.style}
            onChange={(e) => set('style', e.target.value)}
            rows={3}
            placeholder="Ví dụ: Thích đi ngắm cảnh thiên nhiên, chụp ảnh, ăn hải sản, nghỉ dưỡng..."
            className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-normal outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={generating}
          className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {generating ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              AI đang tính toán ngân sách và chọn địa điểm...
            </span>
          ) : (
            '✨ Tạo lịch trình với AI'
          )}
        </button>

        <p className="text-center text-xs text-slate-400">
          Sau khi tạo, bạn có thể chỉnh sửa và tùy chỉnh lịch trình ngay tại trang chi tiết.
        </p>
      </form>
    </div>
  );
}
