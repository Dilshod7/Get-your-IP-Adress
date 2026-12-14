'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import useSWR from 'swr'
import { Marker, Polyline, useMap } from 'react-leaflet'
import { ArrowRight, Check, LocateFixed, Phone } from 'lucide-react'
import { MapShell, pinIcon } from '@/components/map/map-shell'
import { useT } from '@/components/i18n-provider'
import type { DictKey } from '@/lib/i18n/en'
import { cn } from '@/lib/utils'

export type TrackedLoad = { id: number; title: string; status: string; origin: string; destination: string; cargoType: string | null }

type TrackData = {
  load: { id: number; title: string; status: string; origin: string; destination: string; originLat: number | null; originLng: number | null; destLat: number | null; destLng: number | null }
  truck: { plate: string; model: string | null; lat: number | null; lng: number | null; speedKmh: number | null; heading: number | null; positionAt: string | null } | null
  driver: { name: string; phone: string | null } | null
}

const STEPS = ['open', 'assigned', 'accepted', 'in_transit', 'delivered'] as const
const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null))

function truckIcon(heading: number | null) {
  return L.divIcon({
    className: '',
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    html: `<div style="width:42px;height:42px;border-radius:50%;background:#0B7A60;border:4px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;transform:rotate(${heading ?? 0}deg)"><svg width="18" height="18" viewBox="0 0 24 24" fill="#FFE08A"><path d="M12 2l7 18-7-4-7 4z"/></svg></div>`,
  })
}

function FitOnce({ points }: { points: [number, number][] }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || points.length === 0) return
    done.current = true
    if (points.length === 1) map.setView(points[0], 11)
    else map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: 10 })
  }, [points, map])
  return null
}

function Recenter({ target, nonce }: { target: [number, number] | null; nonce: number }) {
  const map = useMap()
  useEffect(() => {
    if (nonce > 0 && target) map.flyTo(target, Math.max(map.getZoom(), 11), { duration: 0.8 })
  }, [nonce, target, map])
  return null
}

function ago(iso: string | null) {
  if (!iso) return null
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  return Math.abs(mins) < 60 ? rtf.format(mins, 'minute') : rtf.format(Math.round(mins / 60), 'hour')
}

export function CompanyTracker({ loads }: { loads: TrackedLoad[] }) {
  const t = useT()
  const [selected, setSelected] = useState<number | null>(loads.find((l) => ['assigned', 'accepted', 'in_transit'].includes(l.status))?.id ?? loads[0]?.id ?? null)
  const [nonce, setNonce] = useState(0)

  const { data } = useSWR<TrackData | null>(selected ? `/api/portal/track?loadId=${selected}` : null, fetcher, {
    refreshInterval: (d) => (d && ['delivered', 'cancelled'].includes(d.load.status) ? 0 : 10_000),
  })

  const truckPos = data?.truck && data.truck.lat !== null && data.truck.lng !== null ? ([data.truck.lat, data.truck.lng] as [number, number]) : null
  const origin = data && data.load.originLat !== null && data.load.originLng !== null ? ([data.load.originLat, data.load.originLng] as [number, number]) : null
  const dest = data && data.load.destLat !== null && data.load.destLng !== null ? ([data.load.destLat, data.load.destLng] as [number, number]) : null
  const fitPoints = useMemo(() => [truckPos, origin, dest].filter(Boolean) as [number, number][], [truckPos, origin, dest])
  const stepIndex = data ? STEPS.indexOf(data.load.status as (typeof STEPS)[number]) : -1

  if (loads.length === 0) return <p className="text-sm text-muted-foreground">{t('portal.noData')}</p>

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <ul className="max-h-[560px] space-y-2 overflow-y-auto lg:col-span-2" aria-label={t('portal.myLoads')}>
        {loads.map((l) => (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => setSelected(l.id)}
              aria-pressed={selected === l.id}
              className={cn('w-full rounded-lg border p-3 text-left text-sm transition-colors', selected === l.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:bg-accent')}
            >
              <span className="flex items-center gap-2 font-medium">
                {l.origin} <ArrowRight className="size-3.5 shrink-0 text-primary rtl:rotate-180" aria-hidden="true" /> {l.destination}
              </span>
              <span className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate">{l.title}</span>
                <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">{t(`status.${l.status}` as DictKey)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-4 lg:col-span-3">
        {!data ? (
          <p className="text-sm text-muted-foreground">{t('portal.track.pick')}</p>
        ) : (
          <>
            <ol className="flex items-center gap-1 overflow-x-auto pb-1" aria-label="Status">
              {STEPS.map((s, i) => {
                const done = stepIndex >= i
                return (
                  <li key={s} className="flex flex-1 flex-col items-center gap-1 text-center">
                    <span className={cn('flex size-6 items-center justify-center rounded-full text-xs', done ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                      {done ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
                    </span>
                    <span className={cn('text-[11px] leading-tight', stepIndex === i ? 'font-semibold' : 'text-muted-foreground')}>{t(`status.${s}` as DictKey)}</span>
                  </li>
                )
              })}
            </ol>

            {(data.truck || data.driver) && (
              <dl className="grid gap-3 rounded-lg bg-muted p-3 text-sm sm:grid-cols-3">
                {data.truck && (
                  <div>
                    <dt className="text-xs text-muted-foreground">{t('portal.track.truck')}</dt>
                    <dd className="font-mono font-semibold">{data.truck.plate}</dd>
                  </div>
                )}
                {data.driver && (
                  <div>
                    <dt className="text-xs text-muted-foreground">{t('portal.track.driver')}</dt>
                    <dd className="font-medium">
                      {data.driver.name}
                      {data.driver.phone && (
                        <a href={`tel:${data.driver.phone}`} className="ml-2 inline-flex items-center gap-1 text-primary hover:underline">
                          <Phone className="size-3.5" aria-hidden="true" />
                          {data.driver.phone}
                        </a>
                      )}
                    </dd>
                  </div>
                )}
                {data.truck?.positionAt && (
                  <div>
                    <dt className="text-xs text-muted-foreground">{t('portal.track.updated')}</dt>
                    <dd className="font-medium tabular-nums">
                      {ago(data.truck.positionAt)}
                      {data.truck.speedKmh !== null && ` · ${Math.round(data.truck.speedKmh)} km/h`}
                    </dd>
                  </div>
                )}
              </dl>
            )}

            <p role="status" className="text-sm text-muted-foreground">
              {data.load.status === 'delivered' && t('portal.track.delivered')}
              {data.load.status === 'open' && t('portal.track.open')}
              {['assigned', 'accepted', 'in_transit'].includes(data.load.status) && !truckPos && t('portal.track.waiting')}
            </p>

            <MapShell
              key={data.load.id}
              center={truckPos ?? origin ?? [41.3, 64.5]}
              zoom={truckPos || origin ? 8 : 4}
              className="h-[380px] sm:h-[460px]"
              overlay={
                truckPos && (
                  <button
                    type="button"
                    onClick={() => setNonce((n) => n + 1)}
                    className="absolute bottom-3 left-3 z-[500] flex h-9 items-center gap-2 rounded-lg bg-card px-3 text-xs font-semibold shadow-md hover:bg-accent"
                  >
                    <LocateFixed className="size-4" aria-hidden="true" />
                    {t('portal.track.truck')}
                  </button>
                )
              }
            >
              <FitOnce points={fitPoints} />
              <Recenter target={truckPos} nonce={nonce} />
              {origin && dest && <Polyline positions={[origin, dest]} pathOptions={{ color: '#FFE08A', weight: 3, dashArray: '8 8' }} />}
              {origin && <Marker position={origin} icon={pinIcon(L, 'A', '#F0B429', '#065240')} />}
              {dest && <Marker position={dest} icon={pinIcon(L, 'B', '#0B7A60')} />}
              {truckPos && <Marker position={truckPos} icon={truckIcon(data.truck?.heading ?? null)} zIndexOffset={1000} />}
            </MapShell>
          </>
        )}
      </div>
    </div>
  )
}
