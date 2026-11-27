'use client'

import { InputHTMLAttributes, ReactNode, useState } from 'react'
import { inputClass, Spinner } from '@/components/profile/shared'

// ─── Icons (inline, stroke-based, consistent 20px set) ───────────────────────

const svg = 'h-5 w-5'
const common = { fill: 'none', viewBox: '0 0 24 24', strokeWidth: 1.7, stroke: 'currentColor', 'aria-hidden': true } as const

export const MailIcon = () => (
  <svg className={svg} {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5A2.5 2.5 0 015.5 5h13A2.5 2.5 0 0121 7.5v9a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 16.5v-9zm0 .5l9 6 9-6" /></svg>
)
export const LockIcon = () => (
  <svg className={svg} {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M7 11V8a5 5 0 0110 0v3m-11 0h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z" /></svg>
)
export const UserIcon = () => (
  <svg className={svg} {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M15.5 8a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM5 20a7 7 0 0114 0" /></svg>
)
const EyeIcon = () => (
  <svg className={svg} {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z" /></svg>
)
const EyeOffIcon = () => (
  <svg className={svg} {...common}><path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.7C3.9 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 004.1-.9M9.9 9.9a3 3 0 004.2 4.2" /></svg>
)

// ─── Fields ───────────────────────────────────────────────────────────────────

type AuthInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string
  label: string
  icon?: ReactNode
  error?: string | null
  hint?: ReactNode
  trailing?: ReactNode
}

export function AuthInput({ id, label, icon, error, hint, trailing, className = '', ...rest }: AuthInputProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">{icon}</span>}
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`${inputClass} h-11 ${icon ? 'pl-11' : ''} ${trailing ? 'pr-11' : ''} ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''} ${className}`}
          {...rest}
        />
        {trailing && <span className="absolute inset-y-0 right-0 flex items-center pr-1.5">{trailing}</span>}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-red-600" role="alert">{error}</p>
      ) : hint ? (
        <div id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">{hint}</div>
      ) : null}
    </div>
  )
}

export function PasswordInput(props: Omit<AuthInputProps, 'type' | 'trailing' | 'icon'>) {
  const [visible, setVisible] = useState(false)
  return (
    <AuthInput
      {...props}
      icon={<LockIcon />}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          aria-pressed={visible}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  )
}

export function AuthButton({
  loading,
  loadingText,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; loadingText?: string }) {
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Spinner />}
      {loading ? loadingText ?? 'Đang xử lý...' : children}
    </button>
  )
}

export function AuthAlert({ type, children }: { type: 'error' | 'success'; children: ReactNode }) {
  const style = type === 'error'
    ? 'border-red-200 bg-red-50 text-red-700'
    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${style}`}>
      {children}
    </div>
  )
}

/** 4-segment strength hint under the password field. */
export function PasswordStrength({ score }: { score: number }) {
  const labels = ['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh']
  const colors = ['', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500']
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= score ? colors[score] : 'bg-slate-200'}`} />
        ))}
      </div>
      {score > 0 && <p className="mt-1 text-xs text-slate-500">Độ mạnh: <span className="font-medium text-slate-700">{labels[score]}</span></p>}
    </div>
  )
}
