'use client'

import { useEffect, useState } from 'react'
import {
  BUDGET_RANGES, DURATIONS, INTERESTS, Option, Profile, REGIONS, TRANSPORTS, TRAVEL_STYLES,
  durationToBucket, profileApi,
} from '@/lib/profile'
import { Notify, PreferenceCard, Spinner } from './shared'

type Prefs = {
  travelStyle: string | null
  preferredBudget: string | null
  preferredTransport: string | null
  interests: string[]
  preferredRegions: string[]
  duration: string | null
}

const fromProfile = (p: Profile): Prefs => ({
  travelStyle: p.travelStyle,
  preferredBudget: p.preferredBudget,
  preferredTransport: p.preferredTransport,
  interests: p.interests ?? [],
  preferredRegions: p.preferredRegions ?? [],
  duration: durationToBucket(p.preferredTripDuration),
})

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-slate-900">{title}</legend>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  )
}

export default function TravelPreferences({
  profile,
  onChange,
  notify,
}: {
  profile: Profile
  onChange: (p: Profile) => void
  notify: Notify
}) {
  const [prefs, setPrefs] = useState<Prefs>(fromProfile(profile))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setPrefs(fromProfile(profile))
  }, [profile])

  const saved = fromProfile(profile)
  const dirty = JSON.stringify({ ...prefs, interests: [...prefs.interests].sort(), preferredRegions: [...prefs.preferredRegions].sort() })
    !== JSON.stringify({ ...saved, interests: [...saved.interests].sort(), preferredRegions: [...saved.preferredRegions].sort() })

  const single = (key: 'travelStyle' | 'preferredBudget' | 'preferredTransport' | 'duration') => (value: string) =>
    setPrefs((p) => ({ ...p, [key]: p[key] === value ? null : value }))

  const multi = (key: 'interests' | 'preferredRegions') => (value: string) =>
    setPrefs((p) => ({
      ...p,
      [key]: p[key].includes(value) ? p[key].filter((v) => v !== value) : [...p[key], value],
    }))

  const save = async () => {
    if (saving) return
    setSaving(true)
    try {
      const updated = await profileApi.updatePreferences({
        travel_style: prefs.travelStyle,
        preferred_budget: prefs.preferredBudget,
        preferred_transport: prefs.preferredTransport,
        interests: prefs.interests,
        preferred_regions: prefs.preferredRegions,
        preferred_trip_duration: prefs.duration ? Number(prefs.duration) : null,
      })
      onChange(updated)
      notify('Đã lưu sở thích du lịch', 'success')
    } catch (err: any) {
      notify(err.message || 'Lưu sở thích thất bại', 'error')
    } finally {
      setSaving(false)
    }
  }

  const grid = (options: Option[], cols: string, mode: 'radio' | 'checkbox', isSelected: (v: string) => boolean, toggle: (v: string) => void) => (
    <div className={`grid gap-2.5 ${cols}`} role={mode === 'radio' ? 'radiogroup' : 'group'}>
      {options.map((o) => (
        <PreferenceCard key={o.value} option={o} mode={mode} selected={isSelected(o.value)} onToggle={() => toggle(o.value)} />
      ))}
    </div>
  )

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="pref-title">
      <header>
        <h2 id="pref-title" className="text-xl font-bold text-slate-900">Sở thích du lịch của tôi</h2>
        <p className="mt-1 text-sm text-slate-500">
          Hãy chia sẻ sở thích của bạn để AI Travel Go có thể đề xuất những chuyến đi phù hợp hơn.
        </p>
      </header>

      <div className="mt-6 space-y-8 border-t border-slate-100 pt-6">
        <Group title="Phong cách du lịch" hint="Chọn một phong cách chính. Bấm lại để bỏ chọn.">
          {grid(TRAVEL_STYLES, 'sm:grid-cols-2 xl:grid-cols-3', 'radio', (v) => prefs.travelStyle === v, single('travelStyle'))}
        </Group>

        <Group title="Ngân sách yêu thích">
          {grid(BUDGET_RANGES, 'grid-cols-2 xl:grid-cols-4', 'radio', (v) => prefs.preferredBudget === v, single('preferredBudget'))}
        </Group>

        <Group title="Phương tiện di chuyển">
          {grid(TRANSPORTS, 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5', 'radio', (v) => prefs.preferredTransport === v, single('preferredTransport'))}
        </Group>

        <Group title="Sở thích cá nhân" hint="Có thể chọn nhiều mục.">
          {grid(INTERESTS, 'sm:grid-cols-2 xl:grid-cols-3', 'checkbox', (v) => prefs.interests.includes(v), multi('interests'))}
        </Group>

        <Group title="Khu vực muốn khám phá" hint="Có thể chọn nhiều khu vực.">
          {grid(REGIONS, 'grid-cols-1 sm:grid-cols-3', 'checkbox', (v) => prefs.preferredRegions.includes(v), multi('preferredRegions'))}
        </Group>

        <Group title="Thời lượng chuyến đi">
          {grid(DURATIONS, 'grid-cols-2 xl:grid-cols-4', 'radio', (v) => prefs.duration === v, single('duration'))}
        </Group>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
        {dirty && <p className="text-xs text-amber-600 sm:mr-auto">Bạn có thay đổi chưa lưu.</p>}
        <button
          type="button"
          onClick={() => setPrefs(fromProfile(profile))}
          disabled={!dirty || saving}
          className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Hủy thay đổi
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving && <Spinner />}
          {saving ? 'Đang lưu...' : 'Lưu sở thích'}
        </button>
      </div>
    </section>
  )
}
