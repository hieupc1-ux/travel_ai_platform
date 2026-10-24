'use client'

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authFetch } from '../../../lib/api';
import { useRequireAuth } from '../../../lib/useAuth';

interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  totalBudget?: number | string | null;
  createdAt: string;
  days?: Array<{ id: string; dayNumber: number; activities?: unknown[] }>;
}

const emptyForm = {
  title: '',
  destination: '',
  start_date: '',
  end_date: '',
  total_budget: '',
  style: '',
};

const AVAILABLE_DESTINATIONS = [
  'Vũng Tàu',
  'Phan Thiết',
  'Đà Lạt',
];

function formatCurrency(value?: number | string | null) {
  const numeric = Number(value ?? 0);
  if (!numeric) return '0₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(numeric);
}

function getTripDayCount(startDate: string, endDate: string) {
  if (!startDate || !endDate) return 1;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { user, loading: authLoading } = useRequireAuth();

  const loadTrips = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await authFetch<Trip[]>('/api/v1/trips');
      setTrips(data || []);
    } catch (err: any) {
      setError(err.message || 'Không thể tải danh sách chuyến đi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.destination || !formData.start_date || !formData.end_date) {
      setError('Vui lòng nhập đầy đủ thông tin bắt buộc');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      await authFetch('/api/v1/trips', {
        method: 'POST',
        body: JSON.stringify({
          title: formData.title,
          destination: formData.destination,
          start_date: new Date(formData.start_date).toISOString(),
          end_date: new Date(formData.end_date).toISOString(),
          total_budget: formData.total_budget ? Number(formData.total_budget) : null,
          style: formData.style.trim() || null,
        }),
      });

      setIsModalOpen(false);
      setFormData(emptyForm);
      setToast('Tạo thành công');
      await loadTrips();
    } catch (err: any) {
      setError(err.message || 'Tạo chuyến đi thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTrip = async (tripId: string, tripTitle: string) => {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa lịch trình "${tripTitle}" không?\nHành động này không thể hoàn tác.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(tripId);
      await authFetch(`/api/v1/trips/${tripId}`, { method: 'DELETE' });
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
      setToast('Xóa chuyến đi thành công');
    } catch (err: any) {
      setError(err.message || 'Xóa chuyến đi thất bại');
    } finally {
      setDeletingId(null);
    }
  };

  // Auth guard: show spinner while checking auth, redirect handled by useRequireAuth
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-indigo-500 font-semibold">Trips</p>
          <h1 className="text-3xl font-bold text-slate-900">My Trips</h1>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
        >
          <span className="text-lg leading-none">+</span>
          Tạo chuyến đi mới
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-2xl border border-slate-200 bg-slate-100 p-5">
              <div className="h-5 w-2/3 rounded bg-slate-200" />
              <div className="mt-4 h-4 w-1/2 rounded bg-slate-200" />
              <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-lg font-medium text-slate-800">Chưa có chuyến đi nào</p>
          <p className="mt-2 text-sm text-slate-500">Hãy tạo chuyến đi đầu tiên của bạn để bắt đầu lên kế hoạch.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {trips.map((trip) => {
            const tripDays = trip.days?.length || getTripDayCount(trip.startDate, trip.endDate);

            return (
              <div key={trip.id} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Trip</p>
                    <h2 className="mt-2 text-xl font-semibold text-slate-900">{trip.title}</h2>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    {tripDays} days
                  </span>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Điểm đến</span>
                    <span className="font-medium text-slate-900">{trip.destination}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Thời gian</span>
                    <span className="font-medium text-slate-900">
                      {new Date(trip.startDate).toLocaleDateString('vi-VN')} - {new Date(trip.endDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Ngân sách</span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(trip.totalBudget)}</span>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-4 flex items-center gap-2">
  <Link
    href={`/dashboard/trips/${trip.id}`}
    className="flex-1 text-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
  >
    Xem chi tiết
  </Link>
  <button
    type="button"
    disabled={deletingId === trip.id}
    onClick={() => handleDeleteTrip(trip.id, trip.title)}
    title="Xóa chuyến đi"
    className="flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 hover:border-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {deletingId === trip.id ? (
      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
      </svg>
    ) : (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    )}
  </button>
</div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">Tạo chuyến đi mới</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tên chuyến đi</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none ring-0 transition focus:border-indigo-500"
                  placeholder="Ví dụ: Hà Nội 3 ngày 2 đêm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Điểm đến</label>
                <select
                  value={formData.destination}
                  onChange={(e) => handleChange('destination', e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-indigo-500"
                >
                  <option value="" disabled>Chọn điểm đến...</option>
                  {AVAILABLE_DESTINATIONS.map((destination) => (
                    <option key={destination} value={destination}>{destination}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => handleChange('start_date', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => handleChange('end_date', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tổng ngân sách dự kiến</label>
                <input
                  type="number"
                  min="0"
                  value={formData.total_budget}
                  onChange={(e) => handleChange('total_budget', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-indigo-500"
                  placeholder="5000000"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Phong cách du lịch (Sở thích)
                </label>
                <textarea
                  value={formData.style}
                  onChange={(e) => handleChange('style', e.target.value)}
                  className="min-h-24 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 outline-none transition focus:border-indigo-500"
                  placeholder="Ví dụ: Thích đi ngắm cảnh thiên nhiên, chụp ảnh, ăn hải sản..."
                  rows={3}
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu chuyến đi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
