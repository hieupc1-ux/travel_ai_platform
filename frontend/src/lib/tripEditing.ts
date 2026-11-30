import { authFetch } from '@/lib/api'

// ─── Types ────────────────────────────────────────────────────────────────────

export type TimeSlot = 'MORNING' | 'LUNCH' | 'AFTERNOON' | 'EVENING'

export type PlaceLite = {
  id: string
  name: string
  category?: string | null
  description?: string | null
  address?: string | null
  city?: string | null
  priceRange?: number | string | null
  lat?: number | null
  lng?: number | null
  imageUrl?: string | null
  imageCredit?: string | null
  // recommendation extras
  distanceKm?: number | null
  reasons?: string[]
}

export type DraftActivity = {
  /** Stable React/DnD key: the DB id for saved activities, a temp key for new ones. */
  key: string
  /** Present only for activities that already exist in the database. */
  id?: string
  place: PlaceLite | null
  timeSlot: TimeSlot
  note: string
  estimatedCost: number | null
}

export type DraftDay = { id: string; dayNumber: number; activities: DraftActivity[] }

// ─── Labels ───────────────────────────────────────────────────────────────────

export const SLOTS: { value: TimeSlot; label: string; color: string }[] = [
  { value: 'MORNING', label: 'Sáng', color: 'bg-sky-100 text-sky-700' },
  { value: 'LUNCH', label: 'Trưa', color: 'bg-orange-100 text-orange-700' },
  { value: 'AFTERNOON', label: 'Chiều', color: 'bg-violet-100 text-violet-700' },
  { value: 'EVENING', label: 'Tối', color: 'bg-pink-100 text-pink-700' },
]
export const SLOT_ORDER: Record<TimeSlot, number> = { MORNING: 0, LUNCH: 1, AFTERNOON: 2, EVENING: 3 }
export const slotInfo = (s: string) => SLOTS.find((x) => x.value === s) ?? { value: s as TimeSlot, label: s, color: 'bg-slate-100 text-slate-700' }

export const CATEGORY_LABELS: Record<string, string> = {
  ATTRACTION: 'Tham quan',
  RESTAURANT: 'Nhà hàng',
  CAFE: 'Cà phê',
}
export const CATEGORY_BADGE: Record<string, string> = {
  ATTRACTION: 'bg-emerald-100 text-emerald-700',
  RESTAURANT: 'bg-orange-100 text-orange-700',
  CAFE: 'bg-amber-100 text-amber-800',
}

export function defaultSlotFor(category?: string | null): TimeSlot {
  if (category === 'RESTAURANT') return 'LUNCH'
  if (category === 'CAFE') return 'AFTERNOON'
  return 'MORNING'
}

export function formatVnd(value?: number | string | null) {
  const n = Number(value ?? 0)
  if (!n) return '0₫'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)
}

// ─── Draft helpers (pure: they never mutate their input) ──────────────────────

let tempCounter = 0
export const newKey = () => `new-${Date.now()}-${++tempCounter}`

export function toDraft(days: any[]): DraftDay[] {
  return days.map((d) => ({
    id: d.id,
    dayNumber: d.dayNumber,
    activities: [...d.activities]
      .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
      .map((a) => ({
        key: a.id,
        id: a.id,
        place: a.place ?? null,
        timeSlot: a.timeSlot,
        note: a.note ?? '',
        estimatedCost: a.estimatedCost === null || a.estimatedCost === undefined ? (a.place?.priceRange == null ? null : Number(a.place.priceRange)) : Number(a.estimatedCost),
      })),
  }))
}

/** The exact payload sent to the API; also used to detect unsaved changes. */
export function serializeDraft(draft: DraftDay[]) {
  return {
    days: draft.map((d) => ({
      dayNumber: d.dayNumber,
      activities: d.activities.map((a) => ({
        ...(a.id ? { id: a.id } : {}),
        ...(a.place ? { place_id: a.place.id } : {}),
        timeSlot: a.timeSlot,
        note: a.note.trim(),
        estimatedCost: a.estimatedCost,
      })),
    })),
  }
}

export function insertBySlot(list: DraftActivity[], act: DraftActivity): DraftActivity[] {
  let at = 0
  list.forEach((x, i) => {
    if (SLOT_ORDER[x.timeSlot] <= SLOT_ORDER[act.timeSlot]) at = i + 1
  })
  return [...list.slice(0, at), act, ...list.slice(at)]
}

export function addActivity(draft: DraftDay[], dayNumber: number, act: DraftActivity): DraftDay[] {
  return draft.map((d) => (d.dayNumber === dayNumber ? { ...d, activities: insertBySlot(d.activities, act) } : d))
}

export function removeActivity(draft: DraftDay[], key: string): DraftDay[] {
  return draft.map((d) => ({ ...d, activities: d.activities.filter((a) => a.key !== key) }))
}

export function findActivity(draft: DraftDay[], key: string) {
  for (const d of draft) {
    const a = d.activities.find((x) => x.key === key)
    if (a) return { day: d, activity: a }
  }
  return null
}

export function updateActivity(
  draft: DraftDay[],
  key: string,
  patch: Partial<Pick<DraftActivity, 'timeSlot' | 'note' | 'estimatedCost' | 'place'>> & { dayNumber?: number },
): DraftDay[] {
  const found = findActivity(draft, key)
  if (!found) return draft
  const { dayNumber, ...fields } = patch
  const updated: DraftActivity = { ...found.activity, ...fields }
  if (dayNumber !== undefined && dayNumber !== found.day.dayNumber) {
    return addActivity(removeActivity(draft, key), dayNumber, updated)
  }
  return draft.map((d) => ({ ...d, activities: d.activities.map((a) => (a.key === key ? updated : a)) }))
}

/** Move `dragKey` to sit right before `targetKey` (possibly in another day). */
export function moveBefore(draft: DraftDay[], dragKey: string, targetKey: string): DraftDay[] {
  if (dragKey === targetKey) return draft
  const found = findActivity(draft, dragKey)
  if (!found) return draft
  const without = removeActivity(draft, dragKey)
  return without.map((d) => {
    const idx = d.activities.findIndex((a) => a.key === targetKey)
    if (idx === -1) return d
    return { ...d, activities: [...d.activities.slice(0, idx), found.activity, ...d.activities.slice(idx)] }
  })
}

export function moveToDayEnd(draft: DraftDay[], dragKey: string, dayNumber: number): DraftDay[] {
  const found = findActivity(draft, dragKey)
  if (!found) return draft
  return removeActivity(draft, dragKey).map((d) => (d.dayNumber === dayNumber ? { ...d, activities: [...d.activities, found.activity] } : d))
}

export function nudge(draft: DraftDay[], key: string, dir: -1 | 1): DraftDay[] {
  return draft.map((d) => {
    const i = d.activities.findIndex((a) => a.key === key)
    const j = i + dir
    if (i === -1 || j < 0 || j >= d.activities.length) return d
    const next = [...d.activities]
    ;[next[i], next[j]] = [next[j], next[i]]
    return { ...d, activities: next }
  })
}

export function draftPlaceIds(draft: DraftDay[]) {
  return new Set(draft.flatMap((d) => d.activities.map((a) => a.place?.id).filter((x): x is string => !!x)))
}

/** Markers for the map, in itinerary order. Places without real coordinates get no marker. */
export function draftToMapLocations(draft: DraftDay[]) {
  const out: { id: string; name: string; category: string; lat: number; lng: number; label: number; subtitle: string }[] = []
  let n = 0
  for (const d of draft) {
    for (const a of d.activities) {
      n += 1
      const p = a.place
      if (p && typeof p.lat === 'number' && typeof p.lng === 'number' && Number.isFinite(p.lat) && Number.isFinite(p.lng)) {
        out.push({ id: a.key, name: p.name, category: p.category || 'ATTRACTION', lat: p.lat, lng: p.lng, label: n, subtitle: `Ngày ${d.dayNumber} · ${slotInfo(a.timeSlot).label}` })
      }
    }
  }
  return out
}

// ─── API ──────────────────────────────────────────────────────────────────────

export type PlaceSearchResult = { items: PlaceLite[]; pagination: { page: number; limit: number; total: number; totalPages: number } }

export const placesApi = {
  search: (p: { search?: string; category?: string; city?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams()
    if (p.search?.trim()) q.set('search', p.search.trim())
    if (p.category) q.set('category', p.category)
    if (p.city) q.set('city', p.city)
    q.set('page', String(p.page ?? 1))
    q.set('limit', String(p.limit ?? 9))
    return authFetch<PlaceSearchResult>(`/api/v1/places?${q}`)
  },
  meta: () => authFetch<{ cities: string[]; categories: string[] }>('/api/v1/places/meta'),
}

export const tripEditApi = {
  save: (tripId: string, draft: DraftDay[]) =>
    authFetch<any>(`/api/v1/trips/${tripId}/itinerary`, { method: 'PUT', body: JSON.stringify(serializeDraft(draft)) }),
  recommendations: (tripId: string, category?: string) =>
    authFetch<{ items: PlaceLite[]; total: number }>(`/api/v1/trips/${tripId}/recommendations?${new URLSearchParams({ ...(category ? { category } : {}), limit: '12' })}`),
}
