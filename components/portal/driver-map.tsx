'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { Circle, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet'
import { Crosshair, LocateFixed, Radio } from 'lucide-react'
import { MapShell, haversineKm, pinIcon } from '@/components/map/map-shell'
import { useT } from '@/components/i18n-provider'
import { cn } from '@/lib/utils'

export type MapLoad = {
  id: number
  status: string
  origin: string
  destination: string
  originLat: number | null
  originLng: number | null
  destLat: number | null
  destLng: number | null
}

type Pos = { lat: number; lng: number; speed: number | null; heading: number | null; accuracy: number }
type Status = 'idle' | 'ok' | 'denied' | 'error'

const SEND_EVERY_MS = 10_000

function meIcon(heading: number | null) {
  return L.divIcon({
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div style="width:40px;height:40px;border-radius:50%;background:#0B7A60;border:4px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;transform:rotate(${heading ?? 0}deg)"><svg width="18" height="18" viewBox="0 0 24 24" fill="#FFE08A"><path d="M12 2l7 18-7-4-7 4z"/></svg></div>`,
  })
}

function FollowMe({ pos, follow, nonce, onUserDrag }: { pos: Pos | null; follow: boolean; nonce: number; onUserDrag: () => void }) {
  const map = useMap()
  useMapEvents({ dragstart: onUserDrag })
  useEffect(() => {
    if (pos && follow) map.setView([pos.lat, pos.lng], Math.max(map.getZoom(), 13), { animate: true })
  }, [pos, follow, nonce, map])
  return null
}

function FitRoute({ points }: { points: [number, number][] }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || points.length < 2) return
    done.current = true
    map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 10 })
  }, [points, map])
  return null
}

export function DriverMap({ hasTruck, initial, load }: { hasTruck: boolean; initial: { lat: number; lng: number } | null; load: MapLoad | null }) {
  const t = useT()
  const [active, setActive] = useState(false)
  const [pos, setPos] = useState<Pos | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [follow, setFollow] = useState(true)
  const [nonce, setNonce] = useState(0)
  const lastSent = useRef(0)

  useEffect(() => {
    if (!active) return
    if (!('geolocation' in navigator)) {
      setStatus('error')
      return
    }
    const watchId = navigator.geolocation.watchPosition(
      (p) => {
        const next: Pos = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          speed: p.coords.speed !== null ? p.coords.speed * 3.6 : null,
          heading: p.coords.heading,
          accuracy: p.coords.accuracy,
        }
        setPos(next)
        const now = Date.now()
        if (now - lastSent.current < SEND_EVERY_MS) return
        lastSent.current = now
        fetch('/api/driver/location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: next.lat, lng: next.lng, speed: next.speed ?? undefined, heading: next.heading ?? undefined }),
        })
          .then((r) => setStatus(r.ok ? 'ok' : 'error'))
          .catch(() => setStatus('error'))
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [active])

  useEffect(() => {
    if (!active) return
    let lock: { release: () => Promise<void> } | null = null
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
    wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => {
      lock?.release().catch(() => {})
    }
  }, [active])

  const origin = load && load.originLat !== null && load.originLng !== null ? { lat: load.originLat, lng: load.originLng } : null
  const dest = load && load.destLat !== null && load.destLng !== null ? { lat: load.destLat, lng: load.destLng } : null
  const target = load?.status === 'in_transit' ? dest : (origin ?? dest)
  const here = pos ?? initial
  const distance = here && target ? haversineKm(here, target) : null

  const fitPoints = useMemo(() => [here, origin, dest].filter(Boolean).map((p) => [p!.lat, p!.lng] as [number, number]), [here, origin, dest])
  const center: [number, number] = here ? [here.lat, here.lng] : origin ? [origin.lat, origin.lng] : [41.3, 64.5]

  function toggle() {
    setStatus('idle')
    setActive((v) => !v)
    setFollow(true)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!hasTruck}
          onClick={toggle}
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold disabled:opacity-50',
            active ? 'bg-destructive text-white' : 'bg-primary text-primary-foreground',
          )}
        >
          <Radio className="size-4" aria-hidden="true" />
          {active ? t('portal.map.off') : t('portal.map.on')}
        </button>
        <button
          type="button"
          onClick={() => {
            setFollow(true)
            setNonce((n) => n + 1)
          }}
          disabled={!pos}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          <LocateFixed className="size-4" aria-hidden="true" />
          {t('portal.map.locate')}
        </button>
        <p role="status" className="text-sm text-muted-foreground">
          {status === 'denied' && t('portal.map.denied')}
          {status === 'error' && t('portal.map.unavailable')}
          {(status === 'ok' || (active && status === 'idle')) && t('portal.map.sharing')}
        </p>
      </div>

      <MapShell
        center={center}
        zoom={here ? 12 : 4}
        className="h-[420px] sm:h-[520px]"
        overlay={
          (pos || distance !== null) && (
            <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-2 text-xs font-semibold">
              {pos?.speed !== null && pos?.speed !== undefined && (
                <span className="rounded-lg bg-card px-3 py-1.5 shadow-md tabular-nums">
                  {t('portal.map.speed')}: {Math.round(pos.speed)} km/h
                </span>
              )}
              {distance !== null && (
                <span className="rounded-lg bg-card px-3 py-1.5 shadow-md tabular-nums">
                  {Math.round(distance)} km {load?.status === 'in_transit' ? t('portal.map.toTarget') : t('portal.map.toPickup')}
                </span>
              )}
            </div>
          )
        }
      >
        <FollowMe pos={pos} follow={follow} nonce={nonce} onUserDrag={() => setFollow(false)} />
        <FitRoute points={fitPoints} />
        {origin && <Marker position={[origin.lat, origin.lng]} icon={pinIcon(L, 'A', '#F0B429', '#065240')} />}
        {dest && <Marker position={[dest.lat, dest.lng]} icon={pinIcon(L, 'B', '#0B7A60')} />}
        {here && target && <Polyline positions={[[here.lat, here.lng], [target.lat, target.lng]]} pathOptions={{ color: '#FFE08A', weight: 3, dashArray: '8 8' }} />}
        {pos && <Circle center={[pos.lat, pos.lng]} radius={Math.min(pos.accuracy, 500)} pathOptions={{ color: '#14A07F', weight: 1, fillOpacity: 0.12 }} />}
        {here && <Marker position={[here.lat, here.lng]} icon={meIcon(pos?.heading ?? null)} zIndexOffset={1000} />}
      </MapShell>

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Crosshair className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {t('portal.map.keepOpen')}
      </p>
    </div>
  )
}
