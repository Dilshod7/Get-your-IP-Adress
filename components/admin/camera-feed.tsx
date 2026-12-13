'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'

type Kind = 'hls' | 'image' | 'video'

function detectKind(url: string): Kind {
  const path = url.split('?')[0].toLowerCase()
  if (path.endsWith('.m3u8')) return 'hls'
  if (/\.(mjpg|mjpeg|jpg|jpeg|png|cgi)$/.test(path) || /snapshot|mjpg|mjpeg|image/.test(path)) return 'image'
  return 'video'
}

export function CameraFeed({ name, url }: { name: string; url: string }) {
  const kind = detectKind(url)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'loading' | 'live' | 'error'>('loading')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (kind !== 'hls') return
    const video = videoRef.current
    if (!video) return
    let hls: import('hls.js').default | null = null
    let cancelled = false

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url
    } else {
      import('hls.js').then(({ default: Hls }) => {
        if (cancelled) return
        if (!Hls.isSupported()) return setState('error')
        hls = new Hls({ lowLatencyMode: true })
        hls.loadSource(url)
        hls.attachMedia(video)
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) setState('error')
        })
      })
    }
    return () => {
      cancelled = true
      hls?.destroy()
    }
  }, [kind, url])

  // Snapshot-style cameras are refreshed every 2s to behave like a live feed.
  useEffect(() => {
    if (kind !== 'image' || !/\.(jpg|jpeg|png)$|snapshot/i.test(url.split('?')[0])) return
    const id = setInterval(() => setTick((t) => t + 1), 2000)
    return () => clearInterval(id)
  }, [kind, url])

  const imageSrc = tick ? `${url}${url.includes('?') ? '&' : '?'}_=${tick}` : url

  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-ink">
      <div className="relative aspect-video">
        {kind === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt={`${name} jonli kamera`}
            crossOrigin="anonymous"
            className="size-full object-cover"
            onLoad={() => setState('live')}
            onError={() => setState('error')}
          />
        ) : (
          <video
            ref={videoRef}
            src={kind === 'video' ? url : undefined}
            className="size-full object-cover"
            autoPlay
            muted
            playsInline
            controls
            onPlaying={() => setState('live')}
            onError={() => setState('error')}
          />
        )}
        {state === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/60 text-ink-foreground">
            <Loader2 className="size-6 animate-spin" aria-label="Ulanmoqda" />
          </div>
        )}
        {state === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink p-4 text-center text-sm text-ink-foreground">
            <AlertTriangle className="size-6 text-warning" aria-hidden="true" />
            <p>Kameraga ulanib bo‘lmadi. Oqim manzili (HLS .m3u8, MJPEG yoki MP4) va CORS sozlamalarini tekshiring.</p>
          </div>
        )}
        {state === 'live' && (
          <span className="absolute start-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
            <span className="size-2 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
            JONLI
          </span>
        )}
      </div>
      <figcaption className="bg-card px-4 py-2 text-sm font-medium">{name}</figcaption>
    </figure>
  )
}
