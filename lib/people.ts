import 'server-only'
import { and, desc, eq, inArray, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { profiles, trucks, user } from '@/lib/db/schema'

export async function listPeople(roles: string[], archived: boolean) {
  const rows = await db
    .select({ u: user, p: profiles })
    .from(user)
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(and(inArray(user.role, roles), archived ? eq(user.status, 'archived') : ne(user.status, 'archived')))
    .orderBy(desc(user.createdAt))
  return rows
}

export async function driverTruckMap() {
  const rows = await db
    .select({ plate: trucks.plate, driverUserId: trucks.driverUserId })
    .from(trucks)
    .where(isNull(trucks.archivedAt))
  const map = new Map<string, string>()
  for (const r of rows) if (r.driverUserId) map.set(r.driverUserId, r.plate)
  return map
}

export type PersonRow = Awaited<ReturnType<typeof listPeople>>[number]
