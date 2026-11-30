'use client'

import { useEffect, useState } from 'react'

const FALLBACK_TONE: Record<string, { sky: string; hill: string; sea: string; icon: string }> = {
  ATTRACTION: { sky: '#e0e7ff', hill: '#a5b4fc', sea: '#818cf8', icon: '🏞️' },
  RESTAURANT: { sky: '#ffedd5', hill: '#fdba74', sea: '#fb923c', icon: '🍜' },
  CAFE: { sky: '#fef3c7', hill: '#fcd34d', sea: '#f59e0b', icon: '☕' },
}

/** Travel-themed default shown when a place has no photo or its URL fails to load. */
function FallbackArt({ category }: { category: string }) {
  const t = FALLBACK_TONE[category] ?? FALLBACK_TONE.ATTRACTION
  return (
    <div className="relative h-full w-full" role="img" aria-label="Ảnh minh họa mặc định">
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width="320" height="180" fill={t.sky} />
        <circle cx="250" cy="48" r="20" fill="#fff" opacity=".75" />
        <path d="M0 120 L70 70 L120 108 L190 56 L260 112 L320 84 V180 H0 Z" fill={t.hill} />
        <path d="M0 140 Q40 128 80 140 T160 140 T240 140 T320 140 V180 H0 Z" fill={t.sea} opacity=".85" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-4xl opacity-90" aria-hidden>{t.icon}</span>
    </div>
  )
}

/**
 * 16:9 photo area for place cards. Uses object-cover (no stretching), a fixed aspect ratio so
 * every card has the same image height, and falls back to themed artwork on missing/broken URLs.
 */
export default function PlaceImage({
  src,
  alt,
  category,
  credit,
  overlay = true,
  children,
}: {
  src?: string | null
  alt: string
  category: string
  credit?: string | null
  /** Dark top gradient so badges stay readable; turn off for plain thumbnails. */
  overlay?: boolean
  children?: React.ReactNode
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // A different URL (e.g. after a new search) should get a fresh chance to load.
  useEffect(() => {
    setFailed(false)
    setLoaded(false)
  }, [src])

  const showPhoto = !!src && !failed

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
      {showPhoto ? (
        <>
          {!loaded && <div className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src!}
            alt={alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      ) : (
        <FallbackArt category={category} />
      )}

      {/* Keep the badges readable on any photo */}
      {overlay && <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent" aria-hidden />}
      {children && <div className="absolute inset-x-0 top-0 p-4">{children}</div>}

      {showPhoto && credit && (
        <span className="absolute bottom-1.5 right-2 max-w-[85%] truncate rounded bg-black/45 px-1.5 py-0.5 text-[10px] text-white/90" title={credit}>
          {credit}
        </span>
      )}
    </div>
  )
}
