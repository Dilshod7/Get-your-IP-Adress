'use server'

import { revalidatePath } from 'next/cache'
import { randomBytes } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { applications, profiles, trucks } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { createAccount, generateLinkCode, generatePassword, logActivity } from '@/lib/accounts'
import { str, type ActionState } from '@/lib/action-utils'

export async function approveApplication(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('crm')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const id = Number(str(fd, 'id'))
  const [app] = await db.select().from(applications).where(eq(applications.id, id)).limit(1)
  if (!app || app.status !== 'pending') return { error: 'So‘rov topilmadi yoki allaqachon ko‘rib chiqilgan.' }

  const role = app.type === 'driver' ? 'driver' : 'company'
  const password = generatePassword()
  try {
    const userId = await createAccount({ name: app.fullName, email: app.email, password, role })
    await db.insert(profiles).values({
      userId,
      phone: app.phone,
      country: app.country,
      city: app.city,
      companyName: app.companyName,
      licenseNo: app.details.license ?? null,
      telegramLinkCode: role === 'driver' ? generateLinkCode() : null,
      hiredAt: new Date(),
    })

    const plate = app.details.truckPlate?.trim().toUpperCase()
    if (role === 'driver' && plate) {
      const [exists] = await db.select({ id: trucks.id }).from(trucks).where(eq(trucks.plate, plate)).limit(1)
      if (!exists) {
        await db.insert(trucks).values({
          plate,
          model: app.details.truckModel ?? null,
          driverUserId: userId,
          status: 'idle',
          trackerToken: randomBytes(24).toString('hex'),
        })
      }
    }

    await db
      .update(applications)
      .set({ status: 'approved', reviewedBy: actor.id, reviewedAt: new Date(), userId })
      .where(and(eq(applications.id, id), eq(applications.status, 'pending')))
    await logActivity(actor.id, 'approve', 'application', id, { email: app.email, role })
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Tasdiqlashda xatolik.' }
  }

  // No revalidation here: the card must stay mounted so the one-time credentials remain visible.
  // The client refreshes the list once the staff member confirms they copied them.
  return {
    ok: 'So‘rov tasdiqlandi. Login va parolni hozir nusxalab arizachiga yuboring — ular qayta ko‘rsatilmaydi.',
    credentials: { email: app.email, password, name: app.fullName },
  }
}

export async function rejectApplication(formData: FormData) {
  const actor = await assertStaff('crm')
  const id = Number(str(formData, 'id'))
  const note = str(formData, 'note').slice(0, 500)
  await db
    .update(applications)
    .set({ status: 'rejected', reviewedBy: actor.id, reviewedAt: new Date(), reviewNote: note || null })
    .where(and(eq(applications.id, id), eq(applications.status, 'pending')))
  await logActivity(actor.id, 'reject', 'application', id, { note })
  revalidatePath('/admin', 'layout')
}
