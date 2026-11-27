'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { API_BASE_URL } from '@/lib/api'
import { useAuth } from '@/lib/useAuth'
import { isValidEmail, passwordProblem, passwordStrength, PASSWORD_MIN_LENGTH } from '@/lib/authForm'
import AuthLayout from '@/components/auth/AuthLayout'
import { AuthAlert, AuthButton, AuthInput, MailIcon, PasswordInput, PasswordStrength, UserIcon } from '@/components/auth/fields'

type Errors = { fullName?: string; email?: string; password?: string; confirm?: string }

export default function RegisterPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!authLoading && user) router.replace('/dashboard')
  }, [authLoading, user, router])

  const clear = (key: keyof Errors) => setErrors((p) => (p[key] ? { ...p, [key]: undefined } : p))

  // Live mismatch hint once the user has started typing the confirmation.
  const confirmError = errors.confirm ?? (confirm && confirm !== password ? 'Mật khẩu xác nhận không khớp' : undefined)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (inFlight.current) return

    const name = fullName.trim()
    const cleanEmail = email.trim()
    const found: Errors = {}
    if (!name) found.fullName = 'Vui lòng nhập họ và tên'
    else if (name.length < 2) found.fullName = 'Họ và tên cần ít nhất 2 ký tự'
    else if (name.length > 100) found.fullName = 'Họ và tên tối đa 100 ký tự'
    if (!cleanEmail) found.email = 'Vui lòng nhập email'
    else if (!isValidEmail(cleanEmail)) found.email = 'Email không đúng định dạng'
    const pwProblem = passwordProblem(password)
    if (pwProblem) found.password = pwProblem
    if (!confirm) found.confirm = 'Vui lòng nhập lại mật khẩu'
    else if (confirm !== password) found.confirm = 'Mật khẩu xác nhận không khớp'
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    inFlight.current = true
    setSubmitting(true)
    try {
      let res: Response
      try {
        // Request contract unchanged: full_name, email, password. `confirm` stays in the browser.
        res = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ full_name: name, email: cleanEmail, password }),
        })
      } catch {
        setFormError('Không thể kết nối máy chủ. Hãy kiểm tra kết nối mạng và thử lại.')
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        if (res.status === 409) setErrors({ email: 'Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.' })
        else if (res.status >= 500) setFormError('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.')
        else setFormError(data?.error?.message || data?.message || 'Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.')
        return
      }

      // The API returns the created user but no token, so send the user to sign in.
      router.push('/login?registered=1')
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      variant="register"
      title="Tạo tài khoản"
      description="Đăng ký để bắt đầu xây dựng chuyến đi của riêng bạn."
      footer={<>Đã có tài khoản? <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">Đăng nhập</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <AuthAlert type="error">{formError}</AuthAlert>}

        <AuthInput
          id="fullName"
          label="Họ và tên"
          icon={<UserIcon />}
          placeholder="Nhập họ và tên"
          autoComplete="name"
          value={fullName}
          onChange={(e) => { setFullName(e.target.value); clear('fullName') }}
          error={errors.fullName}
          disabled={submitting}
        />

        <AuthInput
          id="email"
          label="Email"
          type="email"
          icon={<MailIcon />}
          placeholder="example@email.com"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); clear('email') }}
          error={errors.email}
          disabled={submitting}
        />

        <div>
          <PasswordInput
            id="password"
            label="Mật khẩu"
            placeholder="Nhập mật khẩu"
            autoComplete="new-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); clear('password') }}
            error={errors.password}
            hint={`Tối thiểu ${PASSWORD_MIN_LENGTH} ký tự, gồm chữ cái và chữ số.`}
            disabled={submitting}
          />
          <PasswordStrength score={passwordStrength(password)} />
        </div>

        <PasswordInput
          id="confirm"
          label="Xác nhận mật khẩu"
          placeholder="Nhập lại mật khẩu"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => { setConfirm(e.target.value); clear('confirm') }}
          error={confirmError}
          disabled={submitting}
        />

        <AuthButton type="submit" loading={submitting} loadingText="Đang tạo tài khoản...">Tạo tài khoản</AuthButton>
      </form>
    </AuthLayout>
  )
}
