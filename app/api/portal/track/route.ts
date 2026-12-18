import { NextResponse } from 'next/server'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads, profiles, trucks, user } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'

export const dynamic = 'force-dynamic'

const LIVE = ['assigned', 'accepted', 'in_transit']

/** Live status and truck position for ONE load, and only for the company that owns it. */
export async function GET(req: Request) {
  const me = await getCurrentUser()
  if (!me || me.role !== 'company') return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const loadId = Number(new URL(req.url).searchParams.get('loadId'))
  if (!Number.isInteger(loadId)) return NextResponse.json({ error: 'invalid' }, { status: 400 })

  const [load] = await db
    .select()
    .from(loads)
    .where(and(eq(loads.id, loadId), eq(loads.companyUserId, me.id), isNull(loads.archivedAt)))
    .limit(1)
  if (!load) return NextResponse.json({ error: 'not_found' }, { status: 404 })

  let truck = null
  let driver = null
  if (load.truckId && LIVE.includes(load.status)) {
    const [t] = await db
      .select({ plate: trucks.plate, model: trucks.model, lat: trucks.lat, lng: trucks.lng, speedKmh: trucks.speedKmh, heading: trucks.heading, positionAt: trucks.positionAt })
      .from(trucks)
      .where(eq(trucks.id, load.truckId))
      .limit(1)
    truck = t ?? null
    if (load.driverUserId && load.status !== 'assigned') {
      const [d] = await db
        .select({ name: user.name, phone: profiles.phone })
        .from(user)
        .leftJoin(profiles, eq(profiles.userId, user.id))
        .where(eq(user.id, load.driverUserId))
        .limit(1)
      driver = d ?? null
    }
  }

  return NextResponse.json({
    load: {
      id: load.id,
      title: load.title,
      status: load.status,
      origin: load.origin,
      destination: load.destination,
      originLat: load.originLat,
      originLng: load.originLng,
      destLat: load.destLat,
      destLng: load.destLng,
    },
    truck,
    driver,
  })
}
