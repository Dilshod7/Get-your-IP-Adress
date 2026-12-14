'use client'

import 'leaflet/dist/leaflet.css'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import L from 'leaflet'
import useSWR from 'swr'
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Camera, Layers, Loader2, Wrench } from 'lucide-react'
import { TRUCK_STATUS_LABELS } from '@/lib/rbac'
import { cn } from '@/lib/utils'

type FleetTruck = {
  id: number
  plate: string
  model: string | null
  driver: string | null
  status: string
  lat: number | null
  lng: number | null
  heading: number | null
  speedKmh: number | null
  fuelPct: number | null
  originName: string | null
  destName: string | null
  destLat: number | null
  destLng: number | null
  positionAt: string | null
  cameraCount: number
}
type PartnerShop = { id: number; name: string; lat: number; lng: number; city: string | null; phone: string | null; services: string | null; open24h: boolean }
type OsmShop = { id: number; name: string; lat: number; lng: number; phone?: string; website?: string; hours?: string }

const STATUS_COLOR: Record<string, string> = {
  moving: '#2fa66a',
  loading: '#F0B429',
  idle: '#7f93ad',
  maintenance: '#e2b13c',
  offline: '#d8453b',
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function truckIcon(t: FleetTruck, selected: boolean) {
  const color = STATUS_COLOR[t.status] ?? '#7f93ad'
  const size = selected ? 38 : 30
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;transform:rotate(${t.heading ?? 0}deg)"><svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M12 2l7 18-7-4-7 4z"/></svg></div>`,
  })
}

const partnerIcon = L.divIcon({
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: '<div style="width:28px;height:28px;border-radius:8px;background:#065240;border:2px solid #F0B429;display:flex;align-items:center;justify-content:center"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F0B429" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a6 6 0 0 1-7.9 7.9l-6.6 6.6a2.1 2.1 0 0 1-3-3l6.6-6.6a6 6 0 0 1 7.9-7.9z"/></svg></div>',
})

function FlyTo({ target }: { target: { lat: number; lng: number; key: number } | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 9), { duration: 1.2 })
  }, [target, map])
  return null
}

function FitOnce({ points }: { points: [number, number][] }) {
  const map = useMap()
  const done = useRef(false)
  useEffect(() => {
    if (done.current || points.length === 0) return
    done.current = true
    map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 7 })
  }, [points, map])
  return null
}

function WorkshopLoader({ enabled, onShops, onState }: { enabled: boolean; onShops: (s: OsmShop[]) => void; onState: (s: 'idle' | 'loading' | 'zoom' | 'error') => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const map = useMap()

  const load = useCallback(async () => {
    if (!enabled) return
    const b = map.getBounds()
    onState('loading')
    try {
      const qs = new URLSearchParams({ south: String(b.getSouth()), west: String(b.getWest()), north: String(b.getNorth()), east: String(b.getEast()) })
      const res = await fetch(`/api/workshops/osm?${qs}`)
      const data = await res.json()
      if (data.tooLarge) {
        onShops([])
        onState('zoom')
      } else if (!res.ok) {
        onState('error')
      } else {
        onShops(data.shops)
        onState('idle')
      }
    } catch {
      onState('error')
    }
  }, [enabled, map, onShops, onState])

  useEffect(() => {
    if (enabled) load()
    else onShops([])
  }, [enabled, load, onShops])

  useMapEvents({
    moveend: () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(load, 700)
    },
  })
  return null
}

export default function LiveMap() {
  const { data } = useSWR<{ trucks: FleetTruck[]; workshops: PartnerShop[] }>('/api/admin/fleet', fetcher, { refreshInterval: 8000 })
  const [satellite, setSatellite] = useState(true)
  const [showShops, setShowShops] = useState(true)
  const [osmShops, setOsmShops] = useState<OsmShop[]>([])
  const [osmState, setOsmState] = useState<'idle' | 'loading' | 'zoom' | 'error'>('idle')
  const [selected, setSelected] = useState<number | null>(null)
  const [target, setTarget] = useState<{ lat: number; lng: number; key: number } | null>(null)

  const trucks = useMemo(() => data?.trucks ?? [], [data])
  const placed = useMemo(() => trucks.filter((t) => t.lat !== null && t.lng !== null), [trucks])
  const fitPoints = useMemo(() => placed.map((t) => [t.lat as number, t.lng as number] as [number, number]), [placed])

  return (
    <div className="grid h-[calc(100svh-9rem)] min-h-[520px] gap-4 lg:grid-cols-[18rem_1fr]">
      <aside className="flex min-h-0 flex-col rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Mashinalar ({trucks.length})</h2>
          <p className="text-xs text-muted-foreground">{placed.length} tasi xaritada</p>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
          {trucks.length === 0 && <li className="p-4 text-sm text-muted-foreground">Hali mashina qo‘shilmagan.</li>}
          {trucks.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                disabled={t.lat === null}
                onClick={() => {
                  setSelected(t.id)
                  if (t.lat !== null && t.lng !== null) setTarget({ lat: t.lat, lng: t.lng, key: Date.now() })
                }}
                className={cn('flex w-full items-start gap-3 px-4 py-3 text-start hover:bg-accent disabled:opacity-60', selected === t.id && 'bg-accent')}
              >
                <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[t.status] ?? '#7f93ad' }} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-sm font-semibold">{t.plate}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {t.driver ?? 'Haydovchisiz'} · {TRUCK_STATUS_LABELS[t.status] ?? t.status}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {t.lat === null ? 'Joylashuv yo‘q' : t.destName ? `→ ${t.destName}` : `${Math.round(t.speedKmh ?? 0)} km/soat`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-border p-3 text-xs">
          {Object.entries(TRUCK_STATUS_LABELS).map(([k, l]) => (
            <span key={k} className="me-3 inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[k] }} aria-hidden="true" />
              {l}
            </span>
          ))}
        </div>
      </aside>

      <div className="relative min-h-0 overflow-hidden rounded-xl border border-border">
        <MapContainer center={[35, 55]} zoom={3} minZoom={2} worldCopyJump className="size-full" scrollWheelZoom>
          {satellite ? (
            <>
              <TileLayer
                attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxZoom={18}
              />
              <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" maxZoom={18} />
            </>
          ) : (
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
          )}

          <FitOnce points={fitPoints} />
          <FlyTo target={target} />
          <WorkshopLoader enabled={showShops} onShops={setOsmShops} onState={setOsmState} />

          {placed.map((t) => (
            <Marker key={t.id} position={[t.lat as number, t.lng as number]} icon={truckIcon(t, selected === t.id)} eventHandlers={{ click: () => setSelected(t.id) }}>
              <Popup>
                <div className="min-w-48 space-y-1 text-sm">
                  <p className="font-mono text-base font-bold">{t.plate}</p>
                  <p>{t.model ?? ''}</p>
                  <p>Haydovchi: {t.driver ?? '—'}</p>
                  <p>Holat: {TRUCK_STATUS_LABELS[t.status] ?? t.status}</p>
                  <p>Tezlik: {Math.round(t.speedKmh ?? 0)} km/soat</p>
                  {t.fuelPct !== null && <p>Yoqilg‘i: {Math.round(t.fuelPct)}%</p>}
                  {(t.originName || t.destName) && (
                    <p>
                      Yo‘nalish: {t.originName ?? '?'} → {t.destName ?? '?'}
                    </p>
                  )}
                  {t.positionAt && <p className="text-xs text-gray-500">Yangilandi: {new Date(t.positionAt).toLocaleString()}</p>}
                  {t.cameraCount > 0 && (
                    <Link href={`/admin/cameras?truck=${t.id}`} className="mt-1 inline-flex items-center gap-1.5 font-semibold text-orange-600">
                      <Camera className="size-4" aria-hidden="true" /> {t.cameraCount} kamerani ochish
                    </Link>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}

          {placed
            .filter((t) => t.destLat !== null && t.destLng !== null)
            .map((t) => (
              <Polyline
                key={`route-${t.id}`}
                positions={[
                  [t.lat as number, t.lng as number],
                  [t.destLat as number, t.destLng as number],
                ]}
                pathOptions={{ color: STATUS_COLOR[t.status] ?? '#fff', weight: 3, dashArray: '8 8', opacity: 0.9 }}
              />
            ))}

          {showShops &&
            (data?.workshops ?? []).map((w) => (
              <Marker key={`p-${w.id}`} position={[w.lat, w.lng]} icon={partnerIcon}>
                <Popup>
                  <div className="space-y-1 text-sm">
                    <p className="font-bold">{w.name}</p>
                    <p className="text-xs">Hamkor ustaxona{w.open24h ? ' · 24/7' : ''}</p>
                    {w.city && <p>{w.city}</p>}
                    {w.phone && <p>{w.phone}</p>}
                    {w.services && <p>{w.services}</p>}
                  </div>
                </Popup>
              </Marker>
            ))}

          {showShops &&
            osmShops.map((s) => (
              <CircleMarker key={`o-${s.id}`} center={[s.lat, s.lng]} radius={6} pathOptions={{ color: '#fff', weight: 2, fillColor: '#F0B429', fillOpacity: 0.95 }}>
                <Popup>
                  <div className="space-y-1 text-sm">
                    <p className="font-bold">{s.name}</p>
                    {s.phone && <p>{s.phone}</p>}
                    {s.hours && <p>{s.hours}</p>}
                    {s.website && (
                      <a href={s.website} target="_blank" rel="noreferrer" className="text-orange-600 underline">
                        Sayt
                      </a>
                    )}
                    <p className="text-xs text-gray-500">OpenStreetMap</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>

        <div className="absolute end-3 top-3 z-[1000] flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setSatellite((v) => !v)}
            aria-pressed={satellite}
            className="flex h-9 items-center gap-2 rounded-lg bg-card px-3 text-sm font-medium shadow-lg hover:bg-accent"
          >
            <Layers className="size-4" aria-hidden="true" />
            {satellite ? 'Sun’iy yo‘ldosh' : 'Oddiy xarita'}
          </button>
          <button
            type="button"
            onClick={() => setShowShops((v) => !v)}
            aria-pressed={showShops}
            className={cn('flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium shadow-lg', showShops ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')}
          >
            <Wrench className="size-4" aria-hidden="true" />
            Ustaxonalar
          </button>
        </div>

        {showShops && osmState !== 'idle' && (
          <p className="absolute bottom-6 start-1/2 z-[1000] flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink/90 px-4 py-2 text-xs text-ink-foreground shadow-lg" role="status">
            {osmState === 'loading' && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
            {osmState === 'loading' && 'Ustaxonalar yuklanmoqda…'}
            {osmState === 'zoom' && 'Ustaxonalarni ko‘rish uchun xaritani yaqinlashtiring'}
            {osmState === 'error' && 'Ustaxonalarni yuklab bo‘lmadi'}
          </p>
        )}
      </div>
    </div>
  )
}
