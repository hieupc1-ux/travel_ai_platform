/** Shared helpers for the login / register forms. */

// Pragmatic email check (the backend does not validate the format).
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(value: string) {
  return EMAIL_RE.test(value)
}

/**
 * The backend has no password policy, so these rules are a frontend-only baseline:
 * at least 8 characters, containing a letter and a digit.
 */
export const PASSWORD_MIN_LENGTH = 8

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Mật khẩu cần tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Mật khẩu cần có cả chữ cái và chữ số'
  return null
}

/** 0 (empty) – 4 (strong). Purely a hint; it never blocks submission on its own. */
export function passwordStrength(password: string): number {
  if (!password) return 0
  let score = 0
  if (password.length >= PASSWORD_MIN_LENGTH) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 14) score++
  return Math.max(1, score)
}

/**
 * Only allow same-site relative paths as post-login redirect targets, so a crafted
 * `?next=` cannot send people to another origin ("//evil.com", "/\evil.com", "https://...").
 */
export function getSafeRedirect(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || typeof next !== 'string') return fallback
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f]/.test(next)) return fallback
  if (next === '/login' || next === '/register') return fallback
  return next
}
