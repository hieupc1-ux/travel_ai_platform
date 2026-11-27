'use client'

export type Notify = (text: string, type: 'success' | 'error') => void

/** Selectable card used for both single (radio) and multi (checkbox) choices. */
export function PreferenceCard({
  option,
  selected,
  onToggle,
  mode,
}: {
  option: { value: string; label: string; icon: string; description?: string }
  selected: boolean
  onToggle: () => void
  mode: 'radio' | 'checkbox'
}) {
  return (
    <button
      type="button"
      role={mode}
      aria-checked={selected}
      onClick={onToggle}
      className={[
        'group relative flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1',
        selected
          ? 'border-indigo-500 bg-indigo-50 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
      ].join(' ')}
    >
      <span className="text-xl leading-none" aria-hidden>{option.icon}</span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${selected ? 'text-indigo-900' : 'text-slate-800'}`}>
          {option.label}
        </span>
        {option.description && (
          <span className="mt-0.5 block text-xs text-slate-500">{option.description}</span>
        )}
      </span>
      <span
        aria-hidden
        className={[
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-bold transition',
          mode === 'radio' ? 'rounded-full' : 'rounded-md',
          selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-transparent',
        ].join(' ')}
      >
        ✓
      </span>
    </button>
  )
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string | null
  children: React.ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition ' +
  'placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 ' +
  'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500'

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}
