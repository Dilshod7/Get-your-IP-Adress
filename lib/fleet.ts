import 'server-only'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { trucks } from '@/lib/db/schema'

export const positionSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  speed: z.coerce.number().min(0).max(300).optional(),
  heading: z.coerce.number().min(0).max(360).optional(),
  fuel: z.coerce.number().min(0).max(100).optional(),
})

export type PositionInput = z.infer<typeof positionSchema>

export async function updateTruckPosition(truckId: number, p: PositionInput) {
  const [current] = await db.select({ status: trucks.status }).from(trucks).where(eq(trucks.id, truckId)).limit(1)
  if (!current) return
  const moving = (p.speed ?? 0) > 5
  const nextStatus = current.status === 'maintenance' ? 'maintenance' : moving ? 'moving' : current.status === 'offline' ? 'idle' : current.status
  await db
    .update(trucks)
    .set({
      lat: p.lat,
      lng: p.lng,
      speedKmh: p.speed ?? null,
      heading: p.heading ?? null,
      ...(p.fuel !== undefined ? { fuelPct: p.fuel } : {}),
      status: nextStatus,
      positionAt: new Date(),
    })
    .where(eq(trucks.id, truckId))
}

export type CameraInput = { name: string; url: string }

/** Parses "Name | https://..." lines; only http(s) URLs are accepted. */
export function parseCameras(text: string): CameraInput[] {
  const out: CameraInput[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const [namePart, ...rest] = line.includes('|') ? line.split('|') : ['Kamera', line]
    const url = rest.join('|').trim() || namePart.trim()
    try {
      const u = new URL(url)
      if (u.protocol !== 'https:' && u.protocol !== 'http:') continue
      out.push({ name: (line.includes('|') ? namePart.trim() : `Kamera ${out.length + 1}`).slice(0, 60), url: u.toString() })
    } catch {
      continue
    }
  }
  return out.slice(0, 8)
}

export function camerasToText(cams: CameraInput[]) {
  return cams.map((c) => `${c.name} | ${c.url}`).join('\n')
}
