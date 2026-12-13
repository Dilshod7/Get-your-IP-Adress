'use server'

import { revalidatePath } from 'next/cache'
import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { trucks } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { parseCameras } from '@/lib/fleet'
import { TRUCK_STATUSES } from '@/lib/rbac'
import { optNum, optStr, str, type ActionState } from '@/lib/action-utils'

export async function createTruck(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('trucks')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const plate = str(fd, 'plate').toUpperCase()
  if (plate.length < 3 || plate.length > 20) return { error: 'Davlat raqamini kiriting.' }
  const capacity = optNum(fd, 'capacityT')
  try {
    const [row] = await db
      .insert(trucks)
      .values({
        plate,
        model: optStr(fd, 'model'),
        trailerType: optStr(fd, 'trailerType'),
        capacityT: capacity !== null ? String(capacity) : null,
        driverUserId: optStr(fd, 'driverUserId'),
        cameras: parseCameras(str(fd, 'cameras')),
        trackerToken: randomBytes(24).toString('hex'),
      })
      .returning({ id: trucks.id })
    await logActivity(actor.id, 'create', 'truck', row.id, { plate })
  } catch {
    return { error: 'Bu raqamli mashina allaqachon mavjud.' }
  }
  revalidatePath('/admin', 'layout')
  return { ok: 'Mashina qo‘shildi.' }
}

export async function updateTruck(formData: FormData) {
  const actor = await assertStaff('trucks')
  const id = Number(str(formData, 'id'))
  const status = str(formData, 'status')
  const capacity = optNum(formData, 'capacityT')
  await db
    .update(trucks)
    .set({
      model: optStr(formData, 'model'),
      trailerType: optStr(formData, 'trailerType'),
      capacityT: capacity !== null ? String(capacity) : null,
      driverUserId: optStr(formData, 'driverUserId'),
      cameras: parseCameras(str(formData, 'cameras')),
      ...((TRUCK_STATUSES as readonly string[]).includes(status) ? { status } : {}),
    })
    .where(eq(trucks.id, id))
  await logActivity(actor.id, 'update', 'truck', id)
  revalidatePath('/admin', 'layout')
}

export async function rotateTrackerToken(formData: FormData) {
  const actor = await assertStaff('trucks')
  const id = Number(str(formData, 'id'))
  await db.update(trucks).set({ trackerToken: randomBytes(24).toString('hex') }).where(eq(trucks.id, id))
  await logActivity(actor.id, 'rotate_token', 'truck', id)
  revalidatePath('/admin/trucks')
}

export async function setTruckArchived(formData: FormData) {
  const actor = await assertStaff('trucks')
  const id = Number(str(formData, 'id'))
  const archived = str(formData, 'archived') === '1'
  await db.update(trucks).set({ archivedAt: archived ? new Date() : null }).where(eq(trucks.id, id))
  await logActivity(actor.id, archived ? 'archive' : 'restore', 'truck', id)
  revalidatePath('/admin', 'layout')
}
