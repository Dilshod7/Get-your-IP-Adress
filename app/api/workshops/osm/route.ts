import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/rbac'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

type Shop = { id: number; name: string; lat: number; lng: number; phone?: string; website?: string; hours?: string }

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

const cache = new Map<string, { at: number; data: Shop[] }>()
const TTL = 10 * 60 * 1000
const MAX_SPAN_LAT = 10
const MAX_SPAN_LNG = 16

function num(v: string | null) {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Public truck-repair workshops from OpenStreetMap (Overpass) inside the visible map area. */
export async function GET(req: Request) {
  const me = await getCurrentUser()
  if (!me || !can(me.role, 'map')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const url = new URL(req.url)
  const south = num(url.searchParams.get('south'))
  const west = num(url.searchParams.get('west'))
  const north = num(url.searchParams.get('north'))
  const east = num(url.searchParams.get('east'))
  if (south === null || west === null || north === null || east === null) return NextResponse.json({ error: 'Invalid bbox' }, { status: 400 })
  if (south < -90 || north > 90 || west < -180 || east > 180 || south >= north || west >= east) {
    return NextResponse.json({ error: 'Invalid bbox' }, { status: 400 })
  }
  if (north - south > MAX_SPAN_LAT || east - west > MAX_SPAN_LNG) return NextResponse.json({ tooLarge: true, shops: [] })

  const r = (n: number) => Math.round(n * 20) / 20
  const key = [r(south), r(west), r(north), r(east)].join(',')
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json({ shops: hit.data })

  const query = `[out:json][timeout:20];(nwr["shop"="truck_repair"](${r(south)},${r(west)},${r(north)},${r(east)});nwr["amenity"="truck_repair"](${r(south)},${r(west)},${r(north)},${r(east)}););out center 400;`
  type Overpass = {
    elements: { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[]
  }

  async function queryMirrors(): Promise<Overpass | null> {
    for (const endpoint of MIRRORS) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'WayGoLogistics/1.0' },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(12000),
        })
        if (!res.ok) continue
        // Some mirrors answer HTTP 200 with an HTML error page, so parse defensively.
        const json = (await res.json()) as Overpass
        if (Array.isArray(json.elements)) return json
      } catch {
        continue
      }
    }
    return null
  }

  try {
    const json = await queryMirrors()
    if (!json) return NextResponse.json({ error: 'Upstream unavailable', shops: [] }, { status: 502 })
    const shops: Shop[] = []
    for (const el of json.elements) {
      const lat = el.lat ?? el.center?.lat
      const lng = el.lon ?? el.center?.lon
      if (lat === undefined || lng === undefined) continue
      const tags = el.tags ?? {}
      shops.push({
        id: el.id,
        name: tags.name ?? 'Truck repair',
        lat,
        lng,
        phone: tags.phone ?? tags['contact:phone'],
        website: tags.website ?? tags['contact:website'],
        hours: tags.opening_hours,
      })
    }
    cache.set(key, { at: Date.now(), data: shops })
    return NextResponse.json({ shops })
  } catch (err) {
    console.error('[osm] overpass failed', err)
    return NextResponse.json({ error: 'Upstream unavailable', shops: [] }, { status: 502 })
  }
}
