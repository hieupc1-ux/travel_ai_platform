'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { authFetch } from '@/lib/api';
import { useRequireAuth } from '@/lib/useAuth';
import { useUnsavedChangesGuard } from '@/lib/useUnsavedChangesGuard';
import {
  DraftActivity, DraftDay, PlaceLite, TimeSlot,
  addActivity, defaultSlotFor, draftPlaceIds, draftToMapLocations, findActivity, moveBefore, moveToDayEnd,
  newKey, nudge, removeActivity, serializeDraft, toDraft, tripEditApi, updateActivity,
} from '@/lib/tripEditing';
import ActivityModal, { ActivityFormValues } from '@/components/trip/ActivityModal';
import EditableItinerary from '@/components/trip/EditableItinerary';
import PlaceDiscovery from '@/components/trip/PlaceDiscovery';

const MapComponent = dynamic(() => import('@/components/MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
  ),
});

type Activity = {
  id: string;
  timeSlot: TimeSlot;
  orderIndex: number;
  estimatedCost?: number | string | null;
  note?: string | null;
  place?: PlaceLite | null;
};

type Day = {
  id: string;
  dayNumber: number;
  dayTitle?: string | null;
  totalDayCost?: number | string | null;
  activities: Activity[];
};

type Trip = {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  totalBudget?: number | string | null;
  styleTag?: string | null;
  days: Day[];
};

type AiActivity = {
  place_id: string;
  timeSlot: TimeSlot;
  note: string;
};

type AiSchedule = {
  days: Array<{
    dayNumber: number;
    activities: AiActivity[];
  }>;
};

const timeSlotMap: Record<TimeSlot, { label: string; color: string }> = {
  MORNING: { label: 'Sáng', color: 'bg-sky-100 text-sky-700' },
  LUNCH: { label: 'Trưa', color: 'bg-orange-100 text-orange-700' },
  AFTERNOON: { label: 'Chiều', color: 'bg-violet-100 text-violet-700' },
  EVENING: { label: 'Tối', color: 'bg-pink-100 text-pink-700' },
};

const categoryColor: Record<string, string> = {
  ATTRACTION: 'bg-emerald-100 text-emerald-700',
  RESTAURANT: 'bg-orange-100 text-orange-700',
  CAFE: 'bg-amber-100 text-amber-800',
};

function formatCurrency(value?: number | string | null) {
  const numeric = Number(value ?? 0);
  if (!numeric) return '0₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(numeric);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

type ModalState =
  | { mode: 'add'; place: PlaceLite }
  | { mode: 'edit'; key: string }
  | null;

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const tripId = params.id;

  const { user, loading: authLoading } = useRequireAuth();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);

  // ── Itinerary editing state ───────────────────────────────────────────────
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<DraftDay[] | null>(null);
  const [baseline, setBaseline] = useState('');
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [version, setVersion] = useState(0); // bump to refresh suggestions after a save / AI run
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    const fetchTrip = async () => {
      if (!tripId || !user) return;

      try {
        setLoading(true);
        setError(null);
        const data = await authFetch<Trip>(`/api/v1/trips/${tripId}`);
        setTrip(data);
      } catch (err: any) {
        setError(err.message || 'Không thể tải lịch trình');
      } finally {
        setLoading(false);
      }
    };

    fetchTrip();
  }, [tripId, user]);

  const dirty = useMemo(
    () => editing && !!draft && JSON.stringify(serializeDraft(draft)) !== baseline,
    [editing, draft, baseline],
  );
  useUnsavedChangesGuard(dirty);

  const tripDuration = useMemo(() => {
    if (!trip) return 0;
    const diff = new Date(trip.endDate).getTime() - new Date(trip.startDate).getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
  }, [trip]);

  // The map always mirrors what is on screen: the draft while editing, saved data otherwise.
  const shownDays = useMemo(() => (editing && draft ? draft : trip ? toDraft(trip.days) : []), [editing, draft, trip]);
  const mapLocations = useMemo(() => draftToMapLocations(shownDays), [shownDays]);
  const usedPlaceIds = useMemo(() => draftPlaceIds(shownDays), [shownDays]);

  const startEdit = () => {
    if (!trip) return;
    const d = toDraft(trip.days);
    setDraft(d);
    setBaseline(JSON.stringify(serializeDraft(d)));
    setEditing(true);
  };

  const cancelEdit = () => {
    if (dirty && !window.confirm('Hủy chỉnh sửa? Các thay đổi chưa lưu sẽ bị mất.')) return;
    setEditing(false);
    setDraft(null);
    setModal(null);
  };

  const saveEdit = async () => {
    if (!trip || !draft || saving || !dirty) return;
    setSaving(true);
    try {
      const saved = await tripEditApi.save(trip.id, draft);
      setTrip(saved);
      setEditing(false);
      setDraft(null);
      setModal(null);
      setVersion((v) => v + 1);
      notify('Đã lưu lịch trình');
    } catch (err) {
      // Stay in edit mode so nothing the user did is lost.
      notify(err instanceof Error ? err.message : 'Không thể lưu lịch trình', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openAdd = (place: PlaceLite) => setModal({ mode: 'add', place });

  const handleDelete = (a: DraftActivity) => {
    const name = a.place?.name || 'hoạt động này';
    if (!window.confirm(`Xóa "${name}" khỏi lịch trình? Địa điểm gốc vẫn được giữ trong hệ thống.`)) return;
    setDraft((d) => (d ? removeActivity(d, a.key) : d));
  };

  const confirmModal = (v: ActivityFormValues) => {
    if (!modal || !draft) return;
    if (modal.mode === 'add') {
      setDraft(addActivity(draft, v.dayNumber, {
        key: newKey(), place: v.place, timeSlot: v.timeSlot, note: v.note, estimatedCost: v.estimatedCost,
      }));
      notify(`Đã thêm "${v.place.name}" vào Ngày ${v.dayNumber}. Nhớ bấm "Lưu thay đổi".`);
    } else {
      setDraft(updateActivity(draft, modal.key, {
        dayNumber: v.dayNumber, timeSlot: v.timeSlot, note: v.note, estimatedCost: v.estimatedCost, place: v.place,
      }));
    }
    setModal(null);
  };

  const modalProps = useMemo(() => {
    if (!modal || !draft) return null;
    const firstDay = draft[0]?.dayNumber ?? 1;
    if (modal.mode === 'add') {
      return {
        initial: {
          dayNumber: firstDay,
          timeSlot: defaultSlotFor(modal.place.category),
          note: '',
          estimatedCost: modal.place.priceRange == null ? null : Number(modal.place.priceRange),
          place: modal.place,
        } as ActivityFormValues,
      };
    }
    const found = findActivity(draft, modal.key);
    if (!found || !found.activity.place) return null;
    return {
      initial: {
        dayNumber: found.day.dayNumber,
        timeSlot: found.activity.timeSlot,
        note: found.activity.note,
        estimatedCost: found.activity.estimatedCost,
        place: found.activity.place,
      } as ActivityFormValues,
    };
  }, [modal, draft]);

  const handleGenerateAiPlan = async () => {
    if (!trip || aiGenerating || editing) return;

    setAiGenerating(true);
    setError(null);

    try {
      const aiApiUrl = process.env.NEXT_PUBLIC_AI_API_URL || 'http://localhost:8000';
      const response = await fetch(`${aiApiUrl}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: trip.destination,
          days: tripDuration,
          budget: Number(trip.totalBudget ?? 0),
          style: trip.styleTag || 'balanced',
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.detail || payload?.message || 'Không thể tạo lịch trình bằng AI');
      }

      const schedule = payload as AiSchedule;
      const scheduleToSave: AiSchedule = {
        days: schedule.days.map((day) => ({
          dayNumber: day.dayNumber,
          activities: day.activities
            .map((activity) => ({
              ...activity,
              note: activity.note || '',
            })),
        })),
      };

      const savedTrip = await authFetch<Trip>(`/api/v1/trips/${trip.id}/save-itinerary`, {
        method: 'POST',
        body: JSON.stringify(scheduleToSave),
      });

      setTrip(savedTrip);
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo lịch trình bằng AI');
    } finally {
      setAiGenerating(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  if (!user) return null;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="animate-pulse rounded-3xl bg-slate-200 p-8" />
        <div className="mt-8 space-y-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
              <div className="h-5 w-1/3 rounded bg-slate-200" />
              <div className="mt-4 h-24 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
          {error || 'Không tìm thấy chuyến đi'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="overflow-hidden rounded-[28px] bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 text-white shadow-xl shadow-indigo-500/20">
        <div className="p-8 md:p-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.26em] text-indigo-100">Trip itinerary</p>
              <h1 className="mt-3 text-3xl font-bold md:text-4xl">{trip.title}</h1>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {editing ? (
                <>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    disabled={saving}
                    className="inline-flex items-center justify-center rounded-2xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
                  >
                    Hủy chỉnh sửa
                  </button>
                  <button
                    type="button"
                    onClick={saveEdit}
                    disabled={!dirty || saving}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <span aria-hidden>✏️</span>
                  Chỉnh sửa lịch trình
                </button>
              )}

              <button
                type="button"
                onClick={handleGenerateAiPlan}
                disabled={aiGenerating || editing}
                title={editing ? 'Hãy lưu hoặc hủy chỉnh sửa trước khi tạo lại bằng AI' : undefined}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="text-lg">✨</span>
                {aiGenerating ? 'Đang tính toán...' : 'Tạo lịch trình tự động'}
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Điểm đến</p>
              <p className="mt-2 text-xl font-semibold">{trip.destination}</p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Thời gian</p>
              <p className="mt-2 text-base font-medium">
                {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-indigo-100">Thời lượng</p>
              <p className="mt-2 text-xl font-semibold">{tripDuration} ngày</p>
            </div>
          </div>
        </div>
      </header>

      {editing && (
        <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${dirty ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-indigo-200 bg-indigo-50 text-indigo-800'}`} role="status">
          {dirty
            ? 'Bạn đang có thay đổi chưa lưu. Bấm "Lưu thay đổi" để lưu vào lịch trình, hoặc "Hủy chỉnh sửa" để bỏ qua.'
            : 'Chế độ chỉnh sửa: kéo thả hoặc dùng nút ▲▼ để sắp xếp, bấm "Chỉnh sửa"/"Xóa" trên từng hoạt động, và thêm địa điểm ở phần bên dưới.'}
        </div>
      )}

      <main className="mt-10 grid gap-6 lg:grid-cols-[38%_62%]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Bản đồ lộ trình</h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {mapLocations.length} điểm
              </span>
            </div>
            <MapComponent locations={mapLocations} showRoute />
            {mapLocations.length === 0 && (
              <p className="mt-3 text-xs text-slate-500">Chưa có địa điểm nào có tọa độ để hiển thị trên bản đồ.</p>
            )}
          </div>
        </aside>

        {editing && draft ? (
          <EditableItinerary
            draft={draft}
            onMoveBefore={(drag, target) => setDraft((d) => (d ? moveBefore(d, drag, target) : d))}
            onMoveToDayEnd={(drag, dayNumber) => setDraft((d) => (d ? moveToDayEnd(d, drag, dayNumber) : d))}
            onNudge={(key, dir) => setDraft((d) => (d ? nudge(d, key, dir) : d))}
            onEdit={(a) => setModal({ mode: 'edit', key: a.key })}
            onDelete={handleDelete}
          />
        ) : (
          <section className="space-y-8">
            {trip.days.map((day) => (
              <div key={day.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
                <div className="mb-6 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Day</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">Ngày {day.dayNumber}</h2>
                  </div>
                  <div className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600">
                    {day.activities.length} hoạt động
                  </div>
                </div>

                <div className="relative pl-5">
                  <div className="absolute left-3 top-0 h-full w-px bg-slate-200" />

                  <div className="space-y-5">
                    {day.activities.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">
                        Chưa có hoạt động nào cho ngày này.
                      </div>
                    ) : (
                      [...day.activities]
                        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
                        .map((activity) => {
                          const slot = timeSlotMap[activity.timeSlot] || {
                            label: activity.timeSlot,
                            color: 'bg-slate-100 text-slate-700',
                          };
                          const placeCategory = activity.place?.category || 'ATTRACTION';

                          return (
                            <div key={activity.id} className="relative pl-8">
                              <div className="absolute left-[-2px] top-4 h-4 w-4 rounded-full border-4 border-white bg-indigo-500 shadow-md" />

                              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                  <div className="flex items-center gap-3">
                                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${slot.color}`}>
                                      {slot.label}
                                    </span>
                                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${categoryColor[placeCategory] || 'bg-slate-100 text-slate-700'}`}>
                                      {placeCategory}
                                    </span>
                                  </div>

                                  <div className="text-sm font-semibold text-emerald-600">
                                    {formatCurrency(activity.estimatedCost ?? activity.place?.priceRange)}
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <h3 className="text-lg font-semibold text-slate-900">
                                    {activity.place?.name || 'Địa điểm chưa xác định'}
                                  </h3>

                                  {activity.note && (
                                    <p className="mt-2 text-sm text-slate-600">{activity.note}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}
      </main>

      {editing && draft && (
        <PlaceDiscovery
          tripId={trip.id}
          destination={trip.destination}
          usedPlaceIds={usedPlaceIds}
          version={version}
          onAdd={openAdd}
        />
      )}

      {modal && modalProps && draft && (
        <ActivityModal
          key={modal.mode === 'edit' ? modal.key : modal.place.id}
          mode={modal.mode}
          dayNumbers={draft.map((d) => d.dayNumber)}
          initial={modalProps.initial}
          city={trip.destination}
          onConfirm={confirmModal}
          onClose={() => setModal(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-4 right-4 z-[60] rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl sm:left-auto sm:right-6 sm:max-w-sm ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
