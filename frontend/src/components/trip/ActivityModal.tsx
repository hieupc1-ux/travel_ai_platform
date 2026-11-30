'use client'

import { useEffect, useRef, useState } from 'react'
import { CATEGORY_LABELS, PlaceLite, SLOTS, TimeSlot, formatVnd } from '@/lib/tripEditing'
import { usePlaceSearch } from './usePlaceSearch'

export type ActivityFormValues = {
  dayNumber: number
  timeSlot: TimeSlot
  note: string
  estimatedCost: number | null
  place: PlaceLite
}

function PlacePicker({ city, onPick }: { city: string; onPick: (p: PlaceLite) => void }) {
  const [keyword, setKeyword] = useState('')
  const { items, loading, error } = usePlaceSearch({ search: keyword, category: '', city, pageSize: 6 })
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <input
        autoFocus type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)}
        placeholder="Tìm địa điểm khác..."
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
      />
      <div className="mt-2 max-h-48 space-y-1 overflow-y-auto" aria-live="polite">
        {error && <p className="px-1 py-2 text-xs text-red-600">{error}</p>}
        {loading ? <p className="px-1 py-2 text-xs text-slate-500">Đang tìm...</p> : items.length === 0 ? (
          <p className="px-1 py-2 text-xs text-slate-500">Không có kết quả.</p>
        ) : items.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} className="flex w-full items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-left text-sm ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:ring-indigo-300">
            <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{p.name}</span><span className="block truncate text-xs text-slate-500">{CATEGORY_LABELS[p.category || ''] || p.category} · {p.city}</span></span>
            <span className="shrink-0 text-xs font-semibold text-indigo-600">Chọn</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function ActivityModal({
  mode, dayNumbers, initial, city, onConfirm, onClose,
}: {
  mode: 'add' | 'edit'
  dayNumbers: number[]
  initial: ActivityFormValues
  /** Restrict the "change place" search to the trip's city (still searchable via the page panel). */
  city: string
  onConfirm: (v: ActivityFormValues) => void
  onClose: () => void
}) {
  const [place, setPlace] = useState<PlaceLite>(initial.place)
  const [dayNumber, setDayNumber] = useState(initial.dayNumber)
  const [timeSlot, setTimeSlot] = useState<TimeSlot>(initial.timeSlot)
  const [note, setNote] = useState(initial.note)
  const [cost, setCost] = useState(initial.estimatedCost === null ? '' : String(initial.estimatedCost))
  const [costTouched, setCostTouched] = useState(false)
  const [changingPlace, setChangingPlace] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const pickPlace = (p: PlaceLite) => {
    setPlace(p)
    setChangingPlace(false)
    // Follow the new place's price unless the user typed their own cost.
    if (!costTouched) setCost(p.priceRange == null ? '' : String(Number(p.priceRange)))
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    let estimatedCost: number | null = null
    if (cost.trim() !== '') {
      estimatedCost = Number(cost)
      if (!Number.isFinite(estimatedCost) || estimatedCost < 0 || estimatedCost > 1_000_000_000) {
        setError('Chi phí phải là số từ 0 đến 1.000.000.000')
        return
      }
    }
    if (note.trim().length > 500) {
      setError('Ghi chú tối đa 500 ký tự')
      return
    }
    onConfirm({ dayNumber, timeSlot, note: note.trim(), estimatedCost, place })
  }

  const field = 'h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="activity-modal-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl outline-none sm:rounded-3xl sm:p-6">
        <h2 id="activity-modal-title" className="text-xl font-bold text-slate-900">{mode === 'add' ? 'Thêm vào lịch trình' : 'Chỉnh sửa hoạt động'}</h2>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Địa điểm</p>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{place.name}</p>
                <p className="truncate text-xs text-slate-500">{CATEGORY_LABELS[place.category || ''] || place.category}{place.city ? ` · ${place.city}` : ''}</p>
              </div>
              {mode === 'edit' && (
                <button type="button" onClick={() => setChangingPlace((v) => !v)} className="shrink-0 text-sm font-semibold text-indigo-600 hover:text-indigo-500">
                  {changingPlace ? 'Đóng' : 'Đổi địa điểm'}
                </button>
              )}
            </div>
            {changingPlace && <PlacePicker city={city} onPick={pickPlace} />}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Ngày
              <select value={dayNumber} onChange={(e) => setDayNumber(Number(e.target.value))} className={`${field} mt-1.5`}>
                {dayNumbers.map((n) => <option key={n} value={n}>Ngày {n}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">Chi phí dự kiến (VNĐ)
              <input type="number" min="0" step="1000" inputMode="numeric" value={cost} onChange={(e) => { setCost(e.target.value); setCostTouched(true) }} placeholder={place.priceRange != null ? formatVnd(place.priceRange) : 'Để trống nếu chưa biết'} className={`${field} mt-1.5`} />
            </label>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Khung giờ</legend>
            <div className="grid grid-cols-4 gap-2" role="radiogroup">
              {SLOTS.map((s) => (
                <button key={s.value} type="button" role="radio" aria-checked={timeSlot === s.value} onClick={() => setTimeSlot(s.value)}
                  className={`h-11 rounded-xl border text-sm font-semibold transition ${timeSlot === s.value ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block text-sm font-medium text-slate-700">Ghi chú
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Ví dụ: đặt bàn trước, mang theo áo khoác..." className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" />
          </label>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="h-11 rounded-xl border border-slate-300 px-5 text-sm font-medium text-slate-700 hover:bg-slate-50">Hủy</button>
            <button type="submit" className="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">
              {mode === 'add' ? 'Thêm vào lịch trình' : 'Cập nhật hoạt động'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
