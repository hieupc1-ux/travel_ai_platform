type TimelineActivity = {
  id?: string;
  place?: {
    name?: string | null;
    category?: string | null;
    imageUrl?: string | null;
  } | null;
  timeSlot: string;
  note?: string | null;
  estimatedCost?: number | string | null;
};

type TimelineDay = {
  id?: string;
  dayNumber: number;
  activities: TimelineActivity[];
};

type ItineraryTimelineProps = {
  days: TimelineDay[];
};

const slotLabels: Record<string, string> = {
  MORNING: 'Sáng',
  LUNCH: 'Trưa',
  AFTERNOON: 'Chiều',
  EVENING: 'Tối',
};

function formatCurrency(value?: number | string | null) {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function ItineraryTimeline({ days }: ItineraryTimelineProps) {
  const orderedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);
  const slotOrder = ['MORNING', 'LUNCH', 'AFTERNOON', 'EVENING'];

  return (
    <div className="space-y-6">
      {orderedDays.map((day) => {
        const activities = [...day.activities].sort(
          (a, b) => slotOrder.indexOf(a.timeSlot) - slotOrder.indexOf(b.timeSlot)
        );

        return (
          <section key={day.id || day.dayNumber} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Ngày {day.dayNumber}</h2>
            <div className="mt-5 space-y-4 border-l-2 border-indigo-100 pl-6">
              {activities.map((activity, index) => (
                <article key={activity.id || `${day.dayNumber}-${activity.timeSlot}-${index}`} className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <span className="absolute -left-[34px] top-5 h-4 w-4 rounded-full border-4 border-white bg-indigo-500" />
                  <div className="flex gap-4">
                    {activity.place?.imageUrl ? (
                      <img src={activity.place.imageUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-2xl">📍</div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                          {slotLabels[activity.timeSlot] || activity.timeSlot}
                        </span>
                        <span className="text-xs font-medium text-slate-500">{activity.place?.category || 'Địa điểm'}</span>
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900">{activity.place?.name || 'Địa điểm chưa xác định'}</h3>
                      {activity.note && <p className="mt-1 text-sm leading-6 text-slate-600">{activity.note}</p>}
                      <p className="mt-2 text-sm font-semibold text-emerald-600">{formatCurrency(activity.estimatedCost)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
