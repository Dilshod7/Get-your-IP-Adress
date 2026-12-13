'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads, trucks } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { createLoad, loadInputSchema } from '@/lib/loads'
import { logActivity } from '@/lib/accounts'
import { notifyDriver } from '@/lib/notify'
import { LOAD_STATUSES } from '@/lib/rbac'
import { str, type ActionState } from '@/lib/action-utils'

export async function createLoadAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('loads')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const parsed = loadInputSchema.safeParse(Object.fromEntries(fd))
  if (!parsed.success) return { error: 'Maydonlarni tekshiring (nom, qayerdan, qayerga majburiy).' }
  const row = await createLoad(parsed.data, { id: actor.id, companyUserId: null })
  revalidatePath('/admin', 'layout')
  return { ok: row.telegramMessageId ? 'Yuk e’lon qilindi va Telegram kanalga joylandi.' : 'Yuk e’lon qilindi (Telegram kanalga yuborilmadi — sozlamalarni tekshiring).' }
}

export async function assignLoad(formData: FormData) {
  const actor = await assertStaff('loads')
  const loadId = Number(str(formData, 'loadId'))
  const truckId = Number(str(formData, 'truckId'))
  const [truck] = await db.select().from(trucks).where(eq(trucks.id, truckId)).limit(1)
  const [load] = await db.select().from(loads).where(eq(loads.id, loadId)).limit(1)
  if (!truck || !load) return
  await db
    .update(loads)
    .set({ truckId: truck.id, driverUserId: truck.driverUserId, status: 'assigned', assignedBy: actor.id })
    .where(eq(loads.id, loadId))
  await db
    .update(trucks)
    .set({ originName: load.origin, destName: load.destination, destLat: load.destLat, destLng: load.destLng })
    .where(eq(trucks.id, truck.id))
  if (truck.driverUserId) {
    await notifyDriver(truck.driverUserId, `Sizga yangi yuk biriktirildi #${load.id}: ${load.origin} → ${load.destination}. ${load.title}`)
  }
  await logActivity(actor.id, 'assign', 'load', loadId, { truck: truck.plate })
  revalidatePath('/admin', 'layout')
}

export async function setLoadStatus(formData: FormData) {
  const actor = await assertStaff('loads')
  const loadId = Number(str(formData, 'loadId'))
  const status = str(formData, 'status')
  if (!(LOAD_STATUSES as readonly string[]).includes(status)) return
  const [load] = await db.select().from(loads).where(eq(loads.id, loadId)).limit(1)
  if (!load) return
  await db
    .update(loads)
    .set({ status, deliveredAt: status === 'delivered' ? new Date() : null })
    .where(eq(loads.id, loadId))
  if (load.truckId && (status === 'in_transit' || status === 'delivered' || status === 'cancelled')) {
    await db
      .update(trucks)
      .set(
        status === 'in_transit'
          ? { status: 'moving', originName: load.origin, destName: load.destination, destLat: load.destLat, destLng: load.destLng }
          : { status: 'idle', destName: null, destLat: null, destLng: null },
      )
      .where(eq(trucks.id, load.truckId))
  }
  if (load.driverUserId) await notifyDriver(load.driverUserId, `Yuk #${load.id} holati yangilandi: ${status}`)
  await logActivity(actor.id, 'status', 'load', loadId, { status })
  revalidatePath('/admin', 'layout')
}

export async function setLoadArchived(formData: FormData) {
  const actor = await assertStaff('loads')
  const loadId = Number(str(formData, 'loadId'))
  const archived = str(formData, 'archived') === '1'
  await db.update(loads).set({ archivedAt: archived ? new Date() : null }).where(eq(loads.id, loadId))
  await logActivity(actor.id, archived ? 'archive' : 'restore', 'load', loadId)
  revalidatePath('/admin', 'layout')
}
