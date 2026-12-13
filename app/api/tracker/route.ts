import { NextResponse } from 'next/server'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { trucks } from '@/lib/db/schema'
import { positionSchema, updateTruckPosition } from '@/lib/fleet'

/** GPS tracker endpoint. Auth: `Authorization: Bearer <truck tracker token>`. */
export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim()
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [truck] = await db
    .select({ id: trucks.id })
    .from(trucks)
    .where(and(eq(trucks.trackerToken, token), isNull(trucks.archivedAt)))
    .limit(1)
  if (!truck) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = positionSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid position' }, { status: 400 })

  await updateTruckPosition(truck.id, parsed.data)
  return NextResponse.json({ ok: true })
}
