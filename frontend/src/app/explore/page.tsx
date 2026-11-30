'use client';

import { useEffect, useMemo, useState } from 'react';
import PlaceImage from '@/components/PlaceImage';

const API_BASE = 'http://localhost:5000';

type CategoryKey = 'ALL' | 'ATTRACTION' | 'RESTAURANT' | 'CAFE';

type Place = {
  id: string;
  name: string;
  description?: string | null;
  category: CategoryKey;
  priceRange?: number | null;
  lat: number;
  lng: number;
  address?: string | null;
  city?: string | null;
  tags?: string[];
  imageUrl?: string | null;
  imageCredit?: string | null;
};

const categoryConfig: Record<
  CategoryKey,
  { label: string; badge: string; active: string; text: string }
> = {
  ALL: { label: 'Tất cả', badge: 'bg-slate-100 text-slate-700', active: 'bg-slate-900 text-white', text: 'text-slate-700' },
  ATTRACTION: { label: 'Tham quan', badge: 'bg-emerald-100 text-emerald-700', active: 'bg-emerald-600 text-white', text: 'text-emerald-700' },
  RESTAURANT: { label: 'Nhà hàng', badge: 'bg-orange-100 text-orange-700', active: 'bg-orange-600 text-white', text: 'text-orange-700' },
  CAFE: { label: 'Cà phê', badge: 'bg-amber-100 text-amber-800', active: 'bg-amber-600 text-white', text: 'text-amber-800' },
};

const categoryTabs: CategoryKey[] = ['ALL', 'ATTRACTION', 'RESTAURANT', 'CAFE'];

function formatCurrency(value?: number | null) {
  const numeric = Number(value ?? 0);
  if (!numeric) return 'Miễn phí';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(numeric);
}

export default function ExplorePage() {
  const [keyword, setKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('ALL');
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPlaces = async () => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (keyword.trim()) params.set('search', keyword.trim());
        if (activeCategory !== 'ALL') params.set('category', activeCategory);
        params.set('page', '1');
        params.set('limit', '20');

        const response = await fetch(`${API_BASE}/api/v1/places?${params.toString()}`);
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error?.message || payload?.message || 'Không thể tải địa điểm');
        }

        setPlaces(payload?.data?.items || []);
      } catch (err: any) {
        setError(err.message || 'Đã xảy ra lỗi');
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    };

    const timeout = setTimeout(fetchPlaces, 250);
    return () => clearTimeout(timeout);
  }, [keyword, activeCategory]);

  const totalVisible = useMemo(() => places.length, [places]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 p-6 text-white shadow-xl shadow-indigo-500/20">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-100">Travel Planner</p>
              <h1 className="mt-2 text-3xl font-bold">Khám phá địa điểm</h1>
            </div>

            <div className="w-full max-w-xl">
              <label className="relative block">
                <span className="sr-only">Tìm kiếm địa điểm</span>
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                  🔍
                </span>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm kiếm nhà hàng, quán cà phê, điểm tham quan..."
                  className="w-full rounded-2xl border border-white/30 bg-white/10 py-3 pl-11 pr-4 text-white placeholder:text-indigo-100 focus:border-white/60 focus:outline-none"
                />
              </label>
            </div>
          </div>
        </header>

        <section className="mb-7">
          <div className="flex flex-wrap gap-3">
            {categoryTabs.map((tab) => {
              const isActive = tab === activeCategory;
              const config = categoryConfig[tab];

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveCategory(tab)}
                  className={[
                    'rounded-full px-4 py-2.5 text-sm font-semibold transition',
                    isActive ? config.active : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100',
                  ].join(' ')}
                >
                  {config.label}
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="h-4 w-20 rounded-full bg-slate-200" />
                <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-full rounded bg-slate-200" />
                <div className="mt-2 h-4 w-5/6 rounded bg-slate-200" />
                <div className="mt-4 flex gap-2">
                  <div className="h-7 w-16 rounded-full bg-slate-200" />
                  <div className="h-7 w-20 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : totalVisible === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">📍</div>
            <h2 className="mt-4 text-xl font-semibold text-slate-800">Không tìm thấy địa điểm</h2>
            <p className="mt-2 text-sm text-slate-500">Thử từ khóa khác hoặc đổi category để thấy thêm kết quả.</p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {places.map((place) => {
              const badgeClass = categoryConfig[place.category]?.badge || 'bg-slate-100 text-slate-700';

              return (
                <article
                  key={place.id}
                  className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <PlaceImage src={place.imageUrl} alt={place.name} category={place.category} credit={place.imageCredit}>
                    <div className="flex items-start justify-between">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${badgeClass}`}>
                        {categoryConfig[place.category]?.label || place.category}
                      </span>
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {place.city || 'Đà Lạt'}
                      </span>
                    </div>
                  </PlaceImage>

                  <div className="p-5">
                    <h3 className="text-xl font-bold text-slate-900">{place.name}</h3>

                    <p className="mt-2 text-sm text-slate-600 line-clamp-3">
                      {place.description || 'Địa điểm du lịch hấp dẫn cho chuyến đi của bạn.'}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-500">Giá tham khảo</span>
                      <span className="font-semibold text-emerald-600">{formatCurrency(place.priceRange)}</span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500">
                      <span>📍 {place.address || 'Đà Lạt'}</span>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {(place.tags || []).slice(0, 4).map((tag) => (
                        <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
