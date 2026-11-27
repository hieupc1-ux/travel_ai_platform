import Link from 'next/link'
import { ReactNode } from 'react'

const COPY = {
  register: {
    eyebrow: 'AI Travel Go',
    title: 'Bắt đầu hành trình khám phá Việt Nam',
    description:
      'Nhập điểm đến, số ngày và ngân sách. AI sẽ chọn địa điểm thật, cân đối chi phí và dựng lịch trình riêng cho bạn.',
    points: [
      { icon: '🧭', text: 'Lịch trình cá nhân hóa theo sở thích của bạn' },
      { icon: '💰', text: 'Kiểm soát ngân sách cho từng ngày' },
      { icon: '📍', text: 'Khám phá điểm đến, quán ăn và quán cà phê' },
    ],
  },
  login: {
    eyebrow: 'AI Travel Go',
    title: 'Chào mừng bạn trở lại',
    description: 'Tiếp tục hành trình và quản lý những chuyến đi của bạn cùng AI Travel Go.',
    points: [] as { icon: string; text: string }[],
  },
}

/**
 * Two-column shell shared by /login and /register.
 * The photo panel only shows from lg up; on smaller screens the form takes the full width.
 */
export default function AuthLayout({
  variant,
  title,
  description,
  children,
  footer,
}: {
  variant: 'login' | 'register'
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}) {
  const copy = COPY[variant]
  return (
    <div className="mx-auto my-2 grid max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
      {/* Photo panel */}
      <aside
        className="relative hidden min-h-[560px] flex-col justify-between bg-indigo-900 bg-cover bg-center p-9 text-white lg:flex"
        style={{ backgroundImage: "linear-gradient(to top, rgba(30,27,75,.88), rgba(30,27,75,.15) 60%), url('/images/auth-vietnam.jpg')" }}
      >
        <Link href="/home" className="flex w-fit items-center gap-2 text-lg font-bold">
          <span aria-hidden>✈️</span>
          {copy.eyebrow}
        </Link>

        <div>
          <h2 className="text-3xl font-bold leading-tight">{copy.title}</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-indigo-100">{copy.description}</p>
          {copy.points.length > 0 && (
            <ul className="mt-6 space-y-2.5">
              {copy.points.map((p) => (
                <li key={p.text} className="flex items-center gap-3 text-sm text-indigo-50">
                  <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">{p.icon}</span>
                  {p.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Form panel */}
      <section className="flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-10">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{description}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </section>
    </div>
  )
}
