import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { applications } from '@/lib/db/schema'
import { logActivity } from '@/lib/accounts'

const short = z.string().trim().max(120).optional().or(z.literal(''))

const schema = z
  .object({
    type: z.enum(['driver', 'carrier', 'shipper']),
    fullName: z.string().trim().min(2).max(120),
    companyName: short,
    email: z.string().trim().toLowerCase().email().max(160),
    phone: z.string().trim().min(5).max(40),
    country: short,
    city: short,
    message: z.string().trim().max(1500).optional().or(z.literal('')),
    truckPlate: short,
    truckModel: short,
    license: short,
    experience: short,
    fleetSize: short,
    cargoTypes: short,
    website: z.string().max(0).optional(),
  })
  .refine((v) => v.type === 'driver' || Boolean(v.companyName), { path: ['companyName'], message: 'Company name required' })

const hits = new Map<string, number[]>()
const WINDOW_MS = 10 * 60 * 1000
const MAX_HITS = 5

function limited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent)
    return true
  }
  recent.push(now)
  hits.set(ip, recent)
  return false
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (limited(ip)) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const body = await req.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid data' }, { status: 400 })
  const v = parsed.data

  const details: Record<string, string> = {}
  for (const k of ['truckPlate', 'truckModel', 'license', 'experience', 'fleetSize', 'cargoTypes'] as const) {
    if (v[k]) details[k] = v[k] as string
  }

  const [row] = await db
    .insert(applications)
    .values({
      type: v.type,
      fullName: v.fullName,
      companyName: v.companyName || null,
      email: v.email,
      phone: v.phone,
      country: v.country || null,
      city: v.city || null,
      message: v.message || null,
      details,
    })
    .returning({ id: applications.id })

  await logActivity(null, 'apply', 'application', row.id, { type: v.type })
  return NextResponse.json({ ok: true })
}
