import { NextResponse } from 'next/server'
import { eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { trucks, user, workshops } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/rbac'

export const dynamic = 'force-dynamic'

export async function GET() {
  const me = await getCurrentUser()
  if (!me || !can(me.role, 'map')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const withCameras = can(me.role, 'cameras')

  const [rows, shops] = await Promise.all([
    db
      .select({ t: trucks, driver: user.name })
      .from(trucks)
      .leftJoin(user, eq(user.id, trucks.driverUserId))
      .where(isNull(trucks.archivedAt)),
    db.select().from(workshops),
  ])

  return NextResponse.json({
    trucks: rows.map(({ t, driver }) => ({
      id: t.id,
      plate: t.plate,
      model: t.model,
      driver,
      status: t.status,
      lat: t.lat,
      lng: t.lng,
      heading: t.heading,
      speedKmh: t.speedKmh,
      fuelPct: t.fuelPct,
      originName: t.originName,
      destName: t.destName,
      destLat: t.destLat,
      destLng: t.destLng,
      positionAt: t.positionAt,
      cameraCount: t.cameras.length,
      cameras: withCameras ? t.cameras : [],
    })),
    workshops: shops.map((w) => ({
      id: w.id,
      name: w.name,
      lat: w.lat,
      lng: w.lng,
      city: w.city,
      phone: w.phone,
      services: w.services,
      open24h: w.open24h,
    })),
  })
}
