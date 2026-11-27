'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { API_BASE_URL } from '@/lib/api'
import { useAuth } from '@/lib/useAuth'
import { getSafeRedirect, isValidEmail } from '@/lib/authForm'
import AuthLayout from '@/components/auth/AuthLayout'
import { AuthAlert, AuthButton, AuthInput, MailIcon, PasswordInput } from '@/components/auth/fields'

type Errors = { email?: string; password?: string }

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const next = getSafeRedirect(params.get('next'))
  const justRegistered = params.get('registered') === '1'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)

  // Already signed in → go straight to the destination.
  useEffect(() => {
    if (!authLoading && user) router.replace(next)
  }, [authLoading, user, next, router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (inFlight.current) return

    const cleanEmail = email.trim()
    const found: Errors = {}
    if (!cleanEmail) found.email = 'Vui lòng nhập email'
    else if (!isValidEmail(cleanEmail)) found.email = 'Email không đúng định dạng'
    if (!password) found.password = 'Vui lòng nhập mật khẩu'
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    inFlight.current = true
    setSubmitting(true)
    try {
      let res: Response
      try {
        res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password }),
        })
      } catch {
        setFormError('Không thể kết nối máy chủ. Hãy kiểm tra kết nối mạng và thử lại.')
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        if (res.status >= 500) setFormError('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.')
        else if (res.status === 429) setFormError('Bạn thử quá nhiều lần. Vui lòng đợi một lúc rồi thử lại.')
        else setFormError('Email hoặc mật khẩu không chính xác.')
        return
      }

      if (!data?.access_token) {
        setFormError('Phản hồi đăng nhập không hợp lệ. Vui lòng thử lại.')
        return
      }

      // Same storage contract as before: token + user in localStorage. The password is never stored.
      localStorage.setItem('access_token', data.access_token)
      if (data.user) localStorage.setItem('user', JSON.stringify(data.user))
      window.dispatchEvent(new Event('auth:user-updated')) // let the Navbar pick up the session now
      router.push(next)
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      variant="login"
      title="Đăng nhập"
      description="Nhập email và mật khẩu để tiếp tục."
      footer={<>Chưa có tài khoản? <Link href="/register" className="font-semibold text-indigo-600 hover:text-indigo-500">Đăng ký</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {justRegistered && !formError && (
          <AuthAlert type="success">Đăng ký thành công. Hãy đăng nhập để bắt đầu.</AuthAlert>
        )}
        {formError && <AuthAlert type="error">{formError}</AuthAlert>}

        <AuthInput
          id="email"
          label="Email"
          type="email"
          icon={<MailIcon />}
          placeholder="example@email.com"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((p) => ({ ...p, email: undefined })) }}
          error={errors.email}
          disabled={submitting}
        />

        <PasswordInput
          id="password"
          label="Mật khẩu"
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((p) => ({ ...p, password: undefined })) }}
          error={errors.password}
          disabled={submitting}
        />

        <AuthButton type="submit" loading={submitting} loadingText="Đang đăng nhập...">Đăng nhập</AuthButton>
      </form>
    </AuthLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  )
}
