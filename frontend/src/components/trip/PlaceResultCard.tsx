'use client'

import PlaceImage from '@/components/PlaceImage'
import { CATEGORY_BADGE, CATEGORY_LABELS, PlaceLite, formatVnd } from '@/lib/tripEditing'

export default function PlaceResultCard({
  place,
  alreadyAdded,
  onAdd,
  actionLabel = 'Thêm vào lịch trình',
}: {
  place: PlaceLite
  alreadyAdded?: boolean
  onAdd: (place: PlaceLite) => void
  actionLabel?: string
}) {
  const category = place.category || 'ATTRACTION'
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <PlaceImage src={place.imageUrl} alt={place.name} category={category} overlay={false} />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CATEGORY_BADGE[category] || 'bg-slate-100 text-slate-700'}`}>
            {CATEGORY_LABELS[category] || category}
          </span>
          {place.city && <span className="text-xs text-slate-500">{place.city}</span>}
          {alreadyAdded && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">Đã có trong lịch trình</span>}
        </div>
        <h3 className="mt-2 text-base font-semibold text-slate-900">{place.name}</h3>
        {place.address && <p className="mt-0.5 text-xs text-slate-500">📍 {place.address}</p>}
        {place.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{place.description}</p>}

        {(place.reasons?.length || place.distanceKm != null) ? (
          <ul className="mt-2 space-y-0.5 text-xs text-indigo-600">
            {place.reasons?.slice(0, 2).map((r) => <li key={r}>✓ {r}</li>)}
          </ul>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-sm font-semibold text-emerald-600">{formatVnd(place.priceRange)}</span>
          <button
            type="button"
            onClick={() => onAdd(place)}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </article>
  )
}
