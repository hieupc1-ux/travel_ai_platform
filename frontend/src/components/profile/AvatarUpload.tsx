'use client'

import { useRef, useState } from 'react'
import { Profile, profileApi, resolveAvatarUrl, validateAvatarFile } from '@/lib/profile'
import { Notify, Spinner } from './shared'

export function Avatar({
  url,
  name,
  size = 'h-20 w-20 text-3xl',
}: {
  url: string | null
  name: string
  size?: string
}) {
  const src = resolveAvatarUrl(url)
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`Ảnh đại diện của ${name}`} className={`${size} rounded-full object-cover ring-4 ring-indigo-50`} />
  }
  return (
    <div className={`${size} flex items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600 ring-4 ring-indigo-50`} aria-label="Ảnh đại diện mặc định">
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  )
}

export default function AvatarUpload({
  profile,
  onUploaded,
  notify,
}: {
  profile: Profile
  onUploaded: (p: Profile) => void
  notify: Notify
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting the same file
    if (!file) return

    const problem = validateAvatarFile(file)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setUploading(true)
    try {
      const updated = await profileApi.uploadAvatar(file)
      onUploaded(updated)
      notify('Đã cập nhật ảnh đại diện', 'success')
    } catch (err: any) {
      setError(err.message || 'Tải ảnh thất bại')
      notify(err.message || 'Tải ảnh thất bại', 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
      <div className="relative">
        <Avatar url={profile.avatarUrl} name={profile.fullName || profile.email} size="h-24 w-24 text-4xl" />
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70 text-indigo-600">
            <Spinner className="h-6 w-6" />
          </div>
        )}
      </div>
      <div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {uploading ? 'Đang tải ảnh...' : 'Thay đổi ảnh đại diện'}
        </button>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={onFile} aria-label="Chọn ảnh đại diện" />
        <p className="mt-2 text-xs text-slate-400">PNG, JPG hoặc WEBP, tối đa 2MB.</p>
        {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
      </div>
    </div>
  )
}
