'use client'

import { useEffect, useState } from 'react'
import { Profile, profileApi } from '@/lib/profile'
import AvatarUpload from './AvatarUpload'
import { FormField, inputClass, Notify, Spinner } from './shared'

type Form = { fullName: string; phone: string; country: string; province: string; bio: string }

const fromProfile = (p: Profile): Form => ({
  fullName: p.fullName ?? '',
  phone: p.phone ?? '',
  country: p.country ?? '',
  province: p.province ?? '',
  bio: p.bio ?? '',
})

function validate(f: Form): Partial<Record<keyof Form, string>> {
  const errors: Partial<Record<keyof Form, string>> = {}
  if (!f.fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên'
  else if (f.fullName.trim().length > 100) errors.fullName = 'Họ và tên tối đa 100 ký tự'
  if (f.phone.trim() && !/^\+?[0-9 .\-()]{8,20}$/.test(f.phone.trim())) errors.phone = 'Số điện thoại không hợp lệ'
  if (f.country.length > 80) errors.country = 'Tối đa 80 ký tự'
  if (f.province.length > 80) errors.province = 'Tối đa 80 ký tự'
  if (f.bio.length > 500) errors.bio = 'Giới thiệu tối đa 500 ký tự'
  return errors
}

export default function ProfileInformation({
  profile,
  onChange,
  notify,
}: {
  profile: Profile
  onChange: (p: Profile) => void
  notify: Notify
}) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Form>(fromProfile(profile))
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})

  // Keep the form in sync with the server copy while not editing (e.g. after save).
  useEffect(() => {
    if (!editing) setForm(fromProfile(profile))
  }, [profile, editing])

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [key]: e.target.value }))
    if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }))
  }

  const cancel = () => {
    setForm(fromProfile(profile))
    setErrors({})
    setEditing(false)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const updated = await profileApi.update({
        full_name: form.fullName,
        phone: form.phone,
        country: form.country,
        province: form.province,
        bio: form.bio,
      })
      onChange(updated)
      setEditing(false)
      notify('Cập nhật thông tin thành công', 'success')
    } catch (err: any) {
      notify(err.message || 'Cập nhật thất bại', 'error')
    } finally {
      setSaving(false)
    }
  }

  const readOnly = !editing || saving

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="info-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="info-title" className="text-xl font-bold text-slate-900">Thông tin cá nhân</h2>
          <p className="mt-1 text-sm text-slate-500">Quản lý thông tin hiển thị trên tài khoản của bạn.</p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Chỉnh sửa
          </button>
        )}
      </header>

      <div className="mt-6 border-t border-slate-100 pt-6">
        <AvatarUpload profile={profile} onUploaded={onChange} notify={notify} />
      </div>

      <form onSubmit={save} noValidate className="mt-6 space-y-5 border-t border-slate-100 pt-6">
        <FormField label="Họ và tên" htmlFor="fullName" error={errors.fullName}>
          <input id="fullName" className={inputClass} value={form.fullName} onChange={set('fullName')} disabled={readOnly} placeholder="Nhập họ và tên" autoComplete="name" />
        </FormField>

        <FormField label="Email" htmlFor="email" hint="Email là danh tính đăng nhập nên chưa thể thay đổi.">
          <input id="email" type="email" className={inputClass} value={profile.email} disabled readOnly />
        </FormField>

        <FormField label="Số điện thoại" htmlFor="phone" error={errors.phone}>
          <input id="phone" type="tel" className={inputClass} value={form.phone} onChange={set('phone')} disabled={readOnly} placeholder="Ví dụ: 0901234567" autoComplete="tel" />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Quốc gia" htmlFor="country" error={errors.country}>
            <input id="country" className={inputClass} value={form.country} onChange={set('country')} disabled={readOnly} placeholder="Việt Nam" autoComplete="country-name" />
          </FormField>
          <FormField label="Tỉnh/thành phố" htmlFor="province" error={errors.province}>
            <input id="province" className={inputClass} value={form.province} onChange={set('province')} disabled={readOnly} placeholder="TP. Hồ Chí Minh" autoComplete="address-level1" />
          </FormField>
        </div>

        <FormField label="Giới thiệu bản thân" htmlFor="bio" error={errors.bio} hint={`${form.bio.length}/500 ký tự`}>
          <textarea id="bio" rows={4} className={`${inputClass} resize-y`} value={form.bio} onChange={set('bio')} disabled={readOnly} placeholder="Vài dòng về bạn và phong cách du lịch của bạn" />
        </FormField>

        <p className="text-xs text-slate-400">
          Tham gia từ {new Date(profile.createdAt).toLocaleDateString('vi-VN')}
        </p>

        {editing && (
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={cancel} disabled={saving} className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
              {saving && <Spinner />}
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        )}
      </form>
    </section>
  )
}
