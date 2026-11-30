'use client'

import { useEffect, useMemo, useState } from 'react'
import { CATEGORY_LABELS, PlaceLite, placesApi, tripEditApi } from '@/lib/tripEditing'
import PlaceResultCard from './PlaceResultCard'
import { usePlaceSearch } from './usePlaceSearch'

type Meta = { cities: string[]; categories: string[] }

function CategoryChips({ value, onChange, categories }: { value: string; onChange: (v: string) => void; categories: string[] }) {
  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo loại hình">
      <button type="button" className={chip(value === '')} onClick={() => onChange('')}>Tất cả</button>
      {categories.map((c) => (
        <button key={c} type="button" className={chip(value === c)} onClick={() => onChange(c)}>{CATEGORY_LABELS[c] || c}</button>
      ))}
    </div>
  )
}

function Skeletons() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="aspect-video bg-slate-200" />
          <div className="space-y-2 p-4"><div className="h-4 w-1/3 rounded bg-slate-200" /><div className="h-5 w-2/3 rounded bg-slate-200" /><div className="h-4 w-full rounded bg-slate-100" /></div>
        </div>
      ))}
    </div>
  )
}

function SearchTab({ meta, defaultCity, usedPlaceIds, onAdd }: { meta: Meta; defaultCity: string; usedPlaceIds: Set<string>; onAdd: (p: PlaceLite) => void }) {
  const [keyword, setKeyword] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState(defaultCity)
  const { items, loading, loadingMore, error, hasMore, loadMore, total } = usePlaceSearch({ search: keyword, category, city })

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <label className="block">
          <span className="sr-only">Từ khóa</span>
          <input
            type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm theo tên địa điểm..."
            className="h-11 w-full rounded-xl border border-slate-300 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <label className="block">
          <span className="sr-only">Tỉnh/thành phố</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200">
            <option value="">Tất cả tỉnh/thành</option>
            {meta.cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3"><CategoryChips value={category} onChange={setCategory} categories={meta.categories} /></div>

      <div className="mt-5" aria-live="polite">
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? <Skeletons /> : !error && items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Không tìm thấy địa điểm phù hợp. Thử từ khóa khác hoặc bỏ bớt bộ lọc.
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-500">{total} kết quả</p>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => <PlaceResultCard key={p.id} place={p} alreadyAdded={usedPlaceIds.has(p.id)} onAdd={onAdd} />)}
            </div>
            {hasMore && (
              <div className="mt-5 text-center">
                <button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                  {loadingMore ? 'Đang tải...' : 'Xem thêm'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function SuggestionsTab({ tripId, meta, version, usedPlaceIds, onAdd }: { tripId: string; meta: Meta; version: number; usedPlaceIds: Set<string>; onAdd: (p: PlaceLite) => void }) {
  const [category, setCategory] = useState('')
  const [items, setItems] = useState<PlaceLite[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    tripEditApi.recommendations(tripId, category || undefined)
      .then((r) => !cancelled && setItems(r.items))
      .catch((e) => !cancelled && setError(e.message || 'Không thể tải gợi ý'))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [tripId, category, version])

  // Places added to the (unsaved) draft disappear from the list right away.
  const visible = useMemo(() => items.filter((p) => !usedPlaceIds.has(p.id)), [items, usedPlaceIds])

  return (
    <div>
      <CategoryChips value={category} onChange={setCategory} categories={meta.categories} />
      <div className="mt-5" aria-live="polite">
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? <Skeletons /> : !error && visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Chưa có thêm gợi ý nào cho chuyến đi này. Bạn có thể dùng tab Tìm kiếm để tự chọn địa điểm.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((p) => <PlaceResultCard key={p.id} place={p} onAdd={onAdd} />)}
          </div>
        )}
      </div>
    </div>
  )
}

export default function PlaceDiscovery({
  tripId, destination, usedPlaceIds, version, onAdd,
}: {
  tripId: string
  destination: string
  usedPlaceIds: Set<string>
  /** Bump to refetch suggestions (e.g. after the itinerary was saved). */
  version: number
  onAdd: (place: PlaceLite) => void
}) {
  const [tab, setTab] = useState<'search' | 'suggest'>('suggest')
  const [meta, setMeta] = useState<Meta | null>(null)
  const [metaError, setMetaError] = useState<string | null>(null)

  useEffect(() => {
    placesApi.meta().then(setMeta).catch((e) => setMetaError(e.message || 'Không thể tải bộ lọc'))
  }, [])

  const defaultCity = meta?.cities.find((c) => c.toLowerCase() === destination.trim().toLowerCase()) ?? ''
  const tabClass = (active: boolean) =>
    `flex-1 rounded-xl py-2.5 text-sm font-semibold transition ${active ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`

  return (
    <section aria-labelledby="discover-title" className="mt-10 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
      <h2 id="discover-title" className="text-xl font-bold text-slate-900">Thêm địa điểm vào lịch trình</h2>
      <p className="mt-1 text-sm text-slate-500">Chọn địa điểm có sẵn trong hệ thống, sau đó chọn ngày và khung giờ.</p>

      <div className="mt-5 flex gap-1 rounded-2xl bg-slate-100 p-1" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'suggest'} className={tabClass(tab === 'suggest')} onClick={() => setTab('suggest')}>✨ Địa điểm gợi ý</button>
        <button type="button" role="tab" aria-selected={tab === 'search'} className={tabClass(tab === 'search')} onClick={() => setTab('search')}>🔍 Tìm kiếm</button>
      </div>

      <div className="mt-5">
        {metaError && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{metaError}</p>}
        {!meta && !metaError ? <Skeletons /> : meta && (
          // Keep both tabs mounted so filters and results survive switching.
          <>
            <div hidden={tab !== 'suggest'}><SuggestionsTab tripId={tripId} meta={meta} version={version} usedPlaceIds={usedPlaceIds} onAdd={onAdd} /></div>
            <div hidden={tab !== 'search'}><SearchTab meta={meta} defaultCity={defaultCity} usedPlaceIds={usedPlaceIds} onAdd={onAdd} /></div>
          </>
        )}
      </div>
    </section>
  )
}
