import 'server-only'
import { and, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads, trucks } from '@/lib/db/schema'

export async function getPublicStats() {
  try {
    const [[t], [l]] = await Promise.all([
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(trucks)
        .where(and(isNull(trucks.archivedAt), isNotNull(trucks.lat))),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(loads)
        .where(and(eq(loads.status, 'open'), isNull(loads.archivedAt))),
    ])
    return { trucks: t?.n ?? 0, openLoads: l?.n ?? 0 }
  } catch (err) {
    console.error('[public-data] stats failed', err)
    return { trucks: 0, openLoads: 0 }
  }
}

/** Public load board: never exposes the contact phone or the owning account. */
export async function getPublicLoads(limit = 6) {
  try {
    return await db
      .select({
        id: loads.id,
        title: loads.title,
        cargoType: loads.cargoType,
        weightT: loads.weightT,
        origin: loads.origin,
        destination: loads.destination,
        pickupDate: loads.pickupDate,
        price: loads.price,
        currency: loads.currency,
        createdAt: loads.createdAt,
      })
      .from(loads)
      .where(and(eq(loads.status, 'open'), isNull(loads.archivedAt)))
      .orderBy(desc(loads.createdAt))
      .limit(limit)
  } catch (err) {
    console.error('[public-data] loads failed', err)
    return []
  }
}
