import { NextResponse } from 'next/server'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { trucks } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { positionSchema, updateTruckPosition } from '@/lib/fleet'

export async function POST(req: Request) {
  const me = await getCurrentUser()
  if (!me || me.role !== 'driver') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [truck] = await db
    .select({ id: trucks.id })
    .from(trucks)
    .where(and(eq(trucks.driverUserId, me.id), isNull(trucks.archivedAt)))
    .limit(1)
  if (!truck) return NextResponse.json({ error: 'No truck assigned' }, { status: 404 })

  const parsed = positionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid position' }, { status: 400 })

  await updateTruckPosition(truck.id, parsed.data)
  return NextResponse.json({ ok: true })
}
