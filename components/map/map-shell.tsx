'use client'

import 'leaflet/dist/leaflet.css'
import { useState } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { Layers } from 'lucide-react'
import { useT } from '@/components/i18n-provider'
import { cn } from '@/lib/utils'

type Props = {
  center: [number, number]
  zoom: number
  className?: string
  children?: React.ReactNode
  overlay?: React.ReactNode
}

/** Leaflet map with a street/satellite switch. Pan, pinch and scroll-zoom are enabled for the user. */
export function MapShell({ center, zoom, className, children, overlay }: Props) {
  const t = useT()
  const [satellite, setSatellite] = useState(true)
  return (
    <div className={cn('relative isolate overflow-hidden rounded-xl border border-border bg-muted', className)}>
      <MapContainer center={center} zoom={zoom} minZoom={2} scrollWheelZoom className="h-full w-full">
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
        {children}
      </MapContainer>
      <button
        type="button"
        onClick={() => setSatellite((v) => !v)}
        className="absolute right-3 top-3 z-[500] flex h-9 items-center gap-2 rounded-lg bg-card px-3 text-xs font-semibold shadow-md hover:bg-accent"
      >
        <Layers className="size-4" aria-hidden="true" />
        {satellite ? t('portal.map.street') : t('portal.map.satellite')}
      </button>
      {overlay}
    </div>
  )
}

export function pinIcon(L: typeof import('leaflet'), label: string, color: string, textColor = '#fff') {
  return L.divIcon({
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<div style="width:30px;height:30px;border-radius:50%;background:${color};color:${textColor};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font:700 13px/1 system-ui">${label}</div>`,
  })
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
