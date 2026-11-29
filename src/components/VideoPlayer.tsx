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
