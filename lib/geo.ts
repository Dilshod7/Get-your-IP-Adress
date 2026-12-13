import 'server-only'

export type GeoPoint = { lat: number; lng: number; label: string }

const cache = new Map<string, GeoPoint | null>()

/** Geocodes a free-text place name using OpenStreetMap Nominatim. */
export async function geocode(query: string): Promise<GeoPoint | null> {
  const q = query.trim().slice(0, 200)
  if (!q) return null
  const key = q.toLowerCase()
  if (cache.has(key)) return cache.get(key) ?? null
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=en&q=${encodeURIComponent(q)}`
    const res = await fetch(url, {
      headers: { 'User-Agent': 'WayGoLogistics/1.0 (logistics platform)' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { lat: string; lon: string; display_name: string }[]
    const hit = data[0]
    const point = hit ? { lat: Number(hit.lat), lng: Number(hit.lon), label: hit.display_name } : null
    cache.set(key, point)
    return point
  } catch (err) {
    console.error('[geo] geocode failed', err)
    return null
  }
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
