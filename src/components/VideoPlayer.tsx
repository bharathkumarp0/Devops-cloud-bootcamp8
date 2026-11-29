import { useState } from 'react'
import { Play, VideoOff } from 'lucide-react'

type Source =
  | { kind: 'bunny'; src: string }
  | { kind: 'youtube'; id: string }
  | { kind: 'vimeo'; id: string; hash?: string }
  | { kind: 'file'; src: string }

/** Turns a configured URL into a safe player source. Returns null if it is empty or unsupported. */
export function parseVideoUrl(raw: string): Source | null {
  if (!raw) return null

  let u: URL
  try {
    u = new URL(raw, window.location.origin)
  } catch {
    return null
  }

  if (u.protocol !== 'https:' && u.origin !== window.location.origin) return null

  const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '')

  // Accept only Bunny's official embed player URL with a valid signed token pair.
  if (host === 'player.mediadelivery.net') {
    const parts = u.pathname.split('/').filter(Boolean)
    const validPath =
      parts.length === 3 &&
      parts[0] === 'embed' &&
      /^\d+$/.test(parts[1]) &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(parts[2])

    const token = u.searchParams.get('token') || ''
    const expires = u.searchParams.get('expires') || ''

    if (
      !validPath ||
      !/^[a-f0-9]{64}$/i.test(token) ||
      !/^\d{10}$/.test(expires) ||
      Number(expires) <= Math.floor(Date.now() / 1000)
    ) {
      return null
    }

    return { kind: 'bunny', src: u.href }
  }

  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') {
    const parts = u.pathname.split('/').filter(Boolean)
    const id =
      host === 'youtu.be'
        ? parts[0]
        : u.searchParams.get('v') ||
          (['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : '')

    return id && /^[\w-]{11}$/.test(id) ? { kind: 'youtube', id } : null
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const parts = u.pathname.split('/').filter(Boolean)
    const idx = parts.findIndex((part) => /^\d+$/.test(part))
    if (idx < 0) return null

    const hash =
      u.searchParams.get('h') ||
      (parts[idx + 1] && /^[a-f0-9]+$/i.test(parts[idx + 1]) ? parts[idx + 1] : undefined)

    return { kind: 'vimeo', id: parts[idx], hash }
  }

  if (/\.(mp4|webm|ogg|ogv|m4v|mov)$/i.test(u.pathname)) {
    return { kind: 'file', src: u.href }
  }

  return null
}

function PosterArt() {
  return (
    <svg
      viewBox="0 0 640 360"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="pv-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#102A56" />
          <stop offset="1" stopColor="#1769C2" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#pv-bg)" />
      <g stroke="#38BDF8" strokeWidth="6" strokeLinecap="round" opacity=".35">
        <path d="M60 70h150M60 100h230M60 130h120M60 160h190" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="3" opacity=".55">
        <path d="M120 300h100M260 300h100M400 300h100" />
      </g>
      <g fill="#fff" opacity=".85">
        {[110, 250, 390, 530].map((x) => (
          <circle key={x} cx={x} cy="300" r="12" />
        ))}
      </g>
    </svg>
  )
}

type Props = {
  url: string
  title: string
  poster?: string
  startAt?: number
  /** Show a thumbnail + play button first and only load the player after a click. */
  facade?: boolean
  emptyMessage?: string
}

export default function VideoPlayer({
  url,
  title,
  poster,
  startAt,
  facade = false,
  emptyMessage = 'Video coming soon.',
}: Props) {
  const source = parseVideoUrl(url)
  const [started, setStarted] = useState(!facade)
  const [failed, setFailed] = useState(false)
  const frame = 'relative aspect-video w-full overflow-hidden rounded-2xl bg-navy shadow-lift'
  const autoplay = facade || (startAt ?? 0) > 0

  if (!source) {
    if (url) {
      console.warn(
        '[VideoPlayer] Unsupported or unsigned video URL. Use a signed Bunny embed, https mp4/webm, YouTube or Vimeo link.',
      )
    }

    return (
      <div className={frame} role="img" aria-label={title}>
        {poster ? (
          <img
            src={poster}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-60"
            loading="lazy"
          />
        ) : (
          <PosterArt />
        )}
        <div className="absolute inset-0 grid place-items-center bg-navy/40 p-6 text-center text-white">
          <div>
            <VideoOff className="mx-auto mb-2" size={32} aria-hidden="true" />
            <p className="font-semibold">{emptyMessage}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!started) {
    return (
      <div className={frame}>
        {poster ? (
          <img
            src={poster}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <PosterArt />
        )}
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 grid place-items-center bg-navy/20 transition hover:bg-navy/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/60"
        >
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-navy shadow-lift transition group-hover:scale-105 sm:h-20 sm:w-20">
            <Play className="ml-1" size={30} fill="currentColor" aria-hidden="true" />
          </span>
        </button>
      </div>
    )
  }

  if (failed) {
    return (
      <div className={frame} role="alert">
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
          <div>
            <VideoOff className="mx-auto mb-2" size={32} aria-hidden="true" />
            <p className="font-semibold">This video could not be loaded.</p>
            <p className="mt-1 text-sm text-white/70">Please refresh the page or try again later.</p>
          </div>
        </div>
      </div>
    )
  }

  const start = Math.max(0, Math.floor(startAt ?? 0))

  if (source.kind === 'file') {
    return (
      <div className={frame}>
        <video
          key={`${source.src}#${start}`}
          className="h-full w-full bg-black"
          controls
          playsInline
          preload="metadata"
          autoPlay={autoplay}
          poster={poster || undefined}
          aria-label={title}
          onError={() => setFailed(true)}
        >
          <source src={start ? `${source.src}#t=${start}` : source.src} />
          Your browser does not support HTML5 video.
        </video>
      </div>
    )
  }

  const src =
    source.kind === 'bunny'
      ? `${source.src}${start ? `&t=${start}s` : ''}`
      : source.kind === 'youtube'
        ? `https://www.youtube-nocookie.com/embed/${source.id}?rel=0&modestbranding=1&playsinline=1${autoplay ? '&autoplay=1' : ''}${start ? `&start=${start}` : ''}`
        : `https://player.vimeo.com/video/${source.id}?dnt=1${source.hash ? `&h=${source.hash}` : ''}${autoplay ? '&autoplay=1' : ''}${start ? `#t=${start}s` : ''}`

  return (
    <div className={frame}>
      <iframe
        key={src}
        src={src}
        title={title}
        className="absolute inset-0 h-full w-full border-0"
        loading="lazy"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}
