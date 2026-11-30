'use client'

import { useState } from 'react'
import { CATEGORY_BADGE, CATEGORY_LABELS, DraftActivity, DraftDay, formatVnd, slotInfo } from '@/lib/tripEditing'

/** Editing view of the day-by-day itinerary: drag & drop, ▲▼ buttons, edit and delete. */
export default function EditableItinerary({
  draft, onMoveBefore, onMoveToDayEnd, onNudge, onEdit, onDelete,
}: {
  draft: DraftDay[]
  onMoveBefore: (dragKey: string, targetKey: string) => void
  onMoveToDayEnd: (dragKey: string, dayNumber: number) => void
  onNudge: (key: string, dir: -1 | 1) => void
  onEdit: (a: DraftActivity) => void
  onDelete: (a: DraftActivity) => void
}) {
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [overKey, setOverKey] = useState<string | null>(null)
  const [overDay, setOverDay] = useState<number | null>(null)

  const endDrag = () => { setDragKey(null); setOverKey(null); setOverDay(null) }

  return (
    <section className="space-y-8">
      {draft.map((day) => (
        <div key={day.id} className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Day</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">Ngày {day.dayNumber}</h2>
            </div>
            <div className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600">{day.activities.length} hoạt động</div>
          </div>

          <ul
            className={`space-y-3 rounded-2xl p-1 transition ${overDay === day.dayNumber && dragKey ? 'bg-indigo-50 ring-2 ring-indigo-200' : ''}`}
            onDragOver={(e) => { if (dragKey) { e.preventDefault(); setOverDay(day.dayNumber) } }}
            onDragLeave={() => setOverDay((d) => (d === day.dayNumber ? null : d))}
            onDrop={(e) => { e.preventDefault(); if (dragKey) onMoveToDayEnd(dragKey, day.dayNumber); endDrag() }}
          >
            {day.activities.length === 0 && (
              <li className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500">
                Ngày này chưa có hoạt động. Kéo một hoạt động vào đây hoặc thêm địa điểm từ phần bên dưới.
              </li>
            )}
            {day.activities.map((a, index) => {
              const slot = slotInfo(a.timeSlot)
              const category = a.place?.category || 'ATTRACTION'
              const isOver = overKey === a.key && dragKey !== a.key
              return (
                <li
                  key={a.key}
                  draggable
                  onDragStart={(e) => { setDragKey(a.key); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', a.key) }}
                  onDragEnd={endDrag}
                  onDragOver={(e) => { if (dragKey) { e.preventDefault(); e.stopPropagation(); setOverKey(a.key); setOverDay(day.dayNumber) } }}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragKey) onMoveBefore(dragKey, a.key); endDrag() }}
                  className={`rounded-2xl border bg-slate-50 p-3.5 shadow-sm transition ${dragKey === a.key ? 'opacity-40' : ''} ${isOver ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-slate-200'}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-1 hidden cursor-grab select-none text-lg leading-none text-slate-400 sm:block" title="Kéo để sắp xếp" aria-hidden>⋮⋮</span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slot.color}`}>{slot.label}</span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${CATEGORY_BADGE[category] || 'bg-slate-100 text-slate-700'}`}>{CATEGORY_LABELS[category] || category}</span>
                        {a.place && !(typeof a.place.lat === 'number' && typeof a.place.lng === 'number') && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700" title="Địa điểm này chưa có tọa độ nên không hiển thị trên bản đồ">Chưa có tọa độ</span>
                        )}
                        <span className="ml-auto text-sm font-semibold text-emerald-600">{formatVnd(a.estimatedCost)}</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">{a.place?.name || 'Địa điểm chưa xác định'}</h3>
                      {a.note && <p className="mt-1 text-sm text-slate-600">{a.note}</p>}
                      {!a.id && <p className="mt-1 text-xs font-medium text-indigo-600">Mới thêm · chưa lưu</p>}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-3">
                    <button type="button" onClick={() => onNudge(a.key, -1)} disabled={index === 0} aria-label="Đưa lên trên" className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40">▲</button>
                    <button type="button" onClick={() => onNudge(a.key, 1)} disabled={index === day.activities.length - 1} aria-label="Đưa xuống dưới" className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40">▼</button>
                    <button type="button" onClick={() => onEdit(a)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-100">Chỉnh sửa</button>
                    <button type="button" onClick={() => onDelete(a)} className="h-9 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-600 hover:bg-red-100">Xóa</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}
