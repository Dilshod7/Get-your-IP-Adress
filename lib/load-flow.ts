import 'server-only'
import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads, supportTickets, trucks, user } from '@/lib/db/schema'
import { logActivity } from '@/lib/accounts'
import { docsComplete, docsForDriver } from '@/lib/driver-docs'

type Load = typeof loads.$inferSelect

/** Updates a load's status and keeps the assigned truck's state in step. Shared by dispatchers, the driver portal and the Telegram bot. */
export async function applyLoadStatus(load: Load, status: string) {
  await db
    .update(loads)
    .set({ status, deliveredAt: status === 'delivered' ? new Date() : null })
    .where(eq(loads.id, load.id))
  if (!load.truckId) return
  if (status === 'in_transit') {
    await db
      .update(trucks)
      .set({ status: 'moving', originName: load.origin, destName: load.destination, destLat: load.destLat, destLng: load.destLng })
      .where(eq(trucks.id, load.truckId))
  } else if (status === 'delivered' || status === 'cancelled') {
    await db.update(trucks).set({ status: 'idle', destName: null, destLat: null, destLng: null }).where(eq(trucks.id, load.truckId))
  }
}

export type FlowResult = { ok: true; status: string; load: Load } | { ok: false; error: 'not_found' | 'not_available' | 'docs_missing' }

async function ownedLoad(loadId: number, driverId: string) {
  const [l] = await db
    .select()
    .from(loads)
    .where(and(eq(loads.id, loadId), eq(loads.driverUserId, driverId), isNull(loads.archivedAt)))
    .limit(1)
  return l ?? null
}

/** The driver answers a load a dispatcher assigned to them. Accepting needs the three documents on file. */
export async function respondToAssignment(loadId: number, driverId: string, action: 'accept' | 'decline'): Promise<FlowResult> {
  const load = await ownedLoad(loadId, driverId)
  if (!load) return { ok: false, error: 'not_found' }
  if (load.status !== 'assigned') return { ok: false, error: 'not_available' }

  if (action === 'accept') {
    if (!docsComplete(await docsForDriver(driverId))) return { ok: false, error: 'docs_missing' }
    await applyLoadStatus(load, 'accepted')
    await logActivity(driverId, 'accept', 'load', load.id)
    return { ok: true, status: 'accepted', load }
  }

  await db.update(loads).set({ status: 'open', truckId: null, driverUserId: null, assignedBy: null }).where(eq(loads.id, load.id))
  if (load.truckId) await db.update(trucks).set({ destName: null, destLat: null, destLng: null }).where(eq(trucks.id, load.truckId))
  const [driver] = await db.select({ name: user.name }).from(user).where(eq(user.id, driverId)).limit(1)
  await db.insert(supportTickets).values({
    driverUserId: driverId,
    truckId: load.truckId,
    kind: 'load_declined',
    message: `${driver?.name ?? 'Haydovchi'} yuk #${load.id} ni rad etdi: ${load.origin} → ${load.destination}. Yuk yana ochiq, boshqa mashina biriktiring.`,
    source: 'portal',
  })
  await logActivity(driverId, 'decline', 'load', load.id)
  return { ok: true, status: 'open', load }
}

const NEXT: Record<string, string> = { accepted: 'in_transit', in_transit: 'delivered' }

/** Driver moves their own load forward: accepted -> in transit -> delivered. */
export async function advanceDriverLoad(loadId: number, driverId: string): Promise<FlowResult> {
  const load = await ownedLoad(loadId, driverId)
  if (!load) return { ok: false, error: 'not_found' }
  const next = NEXT[load.status]
  if (!next) return { ok: false, error: 'not_available' }
  await applyLoadStatus(load, next)
  await logActivity(driverId, 'status', 'load', load.id, { status: next, via: 'driver' })
  return { ok: true, status: next, load }
}
