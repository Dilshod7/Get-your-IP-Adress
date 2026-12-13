import 'server-only'
import { and, desc, eq, gte, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads, transactions } from '@/lib/db/schema'
import { haversineKm } from '@/lib/geo'
import { rangeStart, type Range } from '@/lib/finance'

export async function driverEarnings(driverUserId: string, range: Exclude<Range, 'all'>) {
  const since = rangeStart(range)
  const rows = await db
    .select({
      currency: transactions.currency,
      income: sql<number>`coalesce(sum(${transactions.amount}) filter (where ${transactions.kind} = 'income'), 0)::float`,
      expense: sql<number>`coalesce(sum(${transactions.amount}) filter (where ${transactions.kind} = 'expense'), 0)::float`,
    })
    .from(transactions)
    .where(and(eq(transactions.driverUserId, driverUserId), since ? gte(transactions.occurredAt, since) : undefined))
    .groupBy(transactions.currency)
  return rows
}

export type NearbyLoad = typeof loads.$inferSelect & { distanceKm: number | null }

export async function latestOpenLoads(limit = 6): Promise<NearbyLoad[]> {
  const rows = await db
    .select()
    .from(loads)
    .where(and(eq(loads.status, 'open'), isNull(loads.archivedAt)))
    .orderBy(desc(loads.createdAt))
    .limit(limit)
  return rows.map((l) => ({ ...l, distanceKm: null }))
}

/** Open loads sorted by distance from a point; loads without coordinates are placed last. */
export async function nearbyLoads(point: { lat: number; lng: number }, limit = 8): Promise<NearbyLoad[]> {
  const open = await db
    .select()
    .from(loads)
    .where(and(eq(loads.status, 'open'), isNull(loads.archivedAt)))
    .orderBy(desc(loads.createdAt))
    .limit(300)
  return open
    .map((l) => ({
      ...l,
      distanceKm: l.originLat !== null && l.originLng !== null ? haversineKm(point, { lat: l.originLat, lng: l.originLng }) : null,
    }))
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, limit)
}
