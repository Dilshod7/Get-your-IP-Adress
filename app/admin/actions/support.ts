'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { supportTickets, workshops } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { geocode } from '@/lib/geo'
import { notifyDriver } from '@/lib/notify'
import { optNum, optStr, str, type ActionState } from '@/lib/action-utils'

export async function updateTicket(formData: FormData) {
  const actor = await assertStaff('tickets')
  const id = Number(str(formData, 'id'))
  const status = str(formData, 'status')
  if (!['open', 'in_progress', 'resolved'].includes(status)) return
  const resolution = str(formData, 'resolution').slice(0, 1000)
  const [ticket] = await db.select().from(supportTickets).where(eq(supportTickets.id, id)).limit(1)
  if (!ticket) return
  await db
    .update(supportTickets)
    .set({
      status,
      resolution: resolution || ticket.resolution,
      assignedTo: ticket.assignedTo ?? actor.id,
      resolvedAt: status === 'resolved' ? new Date() : null,
    })
    .where(eq(supportTickets.id, id))
  if (ticket.driverUserId && (resolution || status !== ticket.status)) {
    await notifyDriver(
      ticket.driverUserId,
      `Dispetcher javobi (#${ticket.id}, ${status === 'resolved' ? 'hal qilindi' : status === 'in_progress' ? 'ko‘rilmoqda' : 'ochiq'})${resolution ? `: ${resolution}` : ''}`,
    )
  }
  await logActivity(actor.id, 'update', 'ticket', id, { status })
  revalidatePath('/admin', 'layout')
}

export async function addWorkshop(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('workshops')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const name = str(fd, 'name')
  if (name.length < 2) return { error: 'Nomini kiriting.' }
  let lat = optNum(fd, 'lat')
  let lng = optNum(fd, 'lng')
  if (lat === null || lng === null) {
    const point = await geocode([str(fd, 'address'), str(fd, 'city'), str(fd, 'country')].filter(Boolean).join(', '))
    if (!point) return { error: 'Joylashuv topilmadi. Manzil yoki koordinatalarni kiriting.' }
    lat = point.lat
    lng = point.lng
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { error: 'Koordinatalar noto‘g‘ri.' }
  const rating = optNum(fd, 'rating')
  const [row] = await db
    .insert(workshops)
    .values({
      name,
      kind: str(fd, 'kind') || 'repair',
      country: optStr(fd, 'country'),
      city: optStr(fd, 'city'),
      address: optStr(fd, 'address'),
      phone: optStr(fd, 'phone'),
      services: optStr(fd, 'services'),
      lat,
      lng,
      open24h: str(fd, 'open24h') === 'on',
      rating: rating !== null && rating >= 0 && rating <= 9.9 ? rating.toFixed(1) : null,
    })
    .returning({ id: workshops.id })
  await logActivity(actor.id, 'create', 'workshop', row.id, { name })
  revalidatePath('/admin', 'layout')
  return { ok: 'Ustaxona qo‘shildi.' }
}

export async function deleteWorkshop(formData: FormData) {
  const actor = await assertStaff('workshops')
  const id = Number(str(formData, 'id'))
  await db.delete(workshops).where(eq(workshops.id, id))
  await logActivity(actor.id, 'delete', 'workshop', id)
  revalidatePath('/admin', 'layout')
}
