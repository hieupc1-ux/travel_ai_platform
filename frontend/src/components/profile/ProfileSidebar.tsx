'use client'

import { Profile } from '@/lib/profile'
import { Avatar } from './AvatarUpload'

export type ProfileTab = 'info' | 'preferences'

const ITEMS: { key: ProfileTab; label: string; icon: string }[] = [
  { key: 'info', label: 'Thông tin cá nhân', icon: '👤' },
  { key: 'preferences', label: 'Sở thích du lịch', icon: '🧭' },
]

/** Vertical sidebar on desktop; becomes a horizontal tab strip on small screens. */
export default function ProfileSidebar({
  profile,
  active,
  onChange,
}: {
  profile: Profile
  active: ProfileTab
  onChange: (tab: ProfileTab) => void
}) {
  const name = profile.fullName || 'Chưa cập nhật tên'
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:p-5">
        <div className="flex items-center gap-3 lg:flex-col lg:gap-0 lg:text-center">
          <Avatar url={profile.avatarUrl} name={profile.fullName || profile.email} size="h-12 w-12 text-lg lg:h-20 lg:w-20 lg:text-3xl" />
          <div className="min-w-0 lg:mt-3">
            <p className="truncate text-sm font-semibold text-slate-900 lg:text-base">{name}</p>
            <p className="truncate text-xs text-slate-500">{profile.email}</p>
          </div>
        </div>

        <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Menu hồ sơ" role="tablist">
          {ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active === item.key}
              onClick={() => onChange(item.key)}
              className={[
                'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                active === item.key
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              ].join(' ')}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </aside>
  )
}
