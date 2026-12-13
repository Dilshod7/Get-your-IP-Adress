'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { profiles, user } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { canAssignRole, isStaffRole, STAFF_ROLES, type Permission } from '@/lib/rbac'
import { createAccount, generateLinkCode, generatePassword, logActivity, revokeSessions, setAccountPassword } from '@/lib/accounts'
import { optNum, optStr, str, type ActionState } from '@/lib/action-utils'

type Kind = 'staff' | 'driver' | 'company'

const KIND_PERMISSION: Record<Kind, Permission> = { staff: 'staff', driver: 'drivers', company: 'companies' }

function permissionForRole(role: string): Permission | null {
  if (isStaffRole(role)) return 'staff'
  if (role === 'driver') return 'drivers'
  if (role === 'company') return 'companies'
  return null
}

const createSchema = z.object({
  kind: z.enum(['staff', 'driver', 'company']),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().max(128).optional(),
})

export async function createPerson(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = createSchema.safeParse({
    kind: str(fd, 'kind'),
    name: str(fd, 'name'),
    email: str(fd, 'email'),
    password: str(fd, 'password') || undefined,
  })
  if (!parsed.success) return { error: 'Ism va email to‘g‘ri kiritilishi kerak.' }
  const { kind, name, email } = parsed.data

  let actor
  try {
    actor = await assertStaff(KIND_PERMISSION[kind])
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }

  let role: string = kind === 'staff' ? str(fd, 'role') : kind
  if (kind === 'staff') {
    if (!(STAFF_ROLES as readonly string[]).includes(role)) return { error: 'Rol noto‘g‘ri.' }
    if (!canAssignRole(actor.role, role)) return { error: 'Bu rolni berishga ruxsatingiz yo‘q.' }
  }

  const password = parsed.data.password && parsed.data.password.length >= 8 ? parsed.data.password : generatePassword()
  if (parsed.data.password && parsed.data.password.length < 8) return { error: 'Parol kamida 8 belgi bo‘lishi kerak.' }

  try {
    const id = await createAccount({ name, email, password, role })
    await db.insert(profiles).values({
      userId: id,
      phone: optStr(fd, 'phone'),
      country: optStr(fd, 'country'),
      city: optStr(fd, 'city'),
      position: optStr(fd, 'position'),
      department: optStr(fd, 'department'),
      salary: optNum(fd, 'salary') !== null ? String(optNum(fd, 'salary')) : null,
      companyName: optStr(fd, 'companyName'),
      licenseNo: optStr(fd, 'licenseNo'),
      telegramLinkCode: role === 'driver' ? generateLinkCode() : null,
      hiredAt: new Date(),
    })
    await logActivity(actor.id, 'create', kind, id, { email, role })
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Akkaunt yaratilmadi.' }
  }
  revalidatePath('/admin', 'layout')
  return { ok: 'Akkaunt yaratildi. Login va parolni hozir nusxalang — ular qayta ko‘rsatilmaydi.', credentials: { email, password, name } }
}

async function loadTarget(userId: string) {
  const [target] = await db.select().from(user).where(eq(user.id, userId)).limit(1)
  if (!target) throw new Error('Foydalanuvchi topilmadi')
  const perm = permissionForRole(target.role)
  if (!perm) throw new Error('Bu foydalanuvchini boshqarib bo‘lmaydi')
  const actor = await assertStaff(perm)
  if (target.role === 'super_admin' && actor.role !== 'super_admin') throw new Error('Bosh administratorni faqat o‘zi boshqara oladi')
  return { target, actor }
}

export async function setPersonStatus(formData: FormData) {
  const userId = str(formData, 'userId')
  const status = str(formData, 'status')
  if (!['active', 'disabled', 'archived'].includes(status)) return
  const { target, actor } = await loadTarget(userId)
  if (target.id === actor.id) return
  await db.update(user).set({ status, updatedAt: new Date() }).where(eq(user.id, userId))
  await db
    .update(profiles)
    .set({ archivedAt: status === 'archived' ? new Date() : null })
    .where(eq(profiles.userId, userId))
  if (status !== 'active') await revokeSessions(userId)
  await logActivity(actor.id, status, 'account', userId, { email: target.email })
  revalidatePath('/admin', 'layout')
}

export async function resetPersonPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { target, actor } = await loadTarget(str(fd, 'userId'))
    const password = generatePassword()
    await setAccountPassword(target.id, password)
    await logActivity(actor.id, 'reset_password', 'account', target.id, { email: target.email })
    return { ok: 'Yangi parol yaratildi. Uni hozir nusxalang.', credentials: { email: target.email, password, name: target.name } }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Xatolik' }
  }
}

export async function updateStaffRole(formData: FormData) {
  const userId = str(formData, 'userId')
  const role = str(formData, 'role')
  if (!(STAFF_ROLES as readonly string[]).includes(role)) return
  const { target, actor } = await loadTarget(userId)
  if (!isStaffRole(target.role) || target.id === actor.id) return
  if (!canAssignRole(actor.role, role)) return
  await db.update(user).set({ role, updatedAt: new Date() }).where(eq(user.id, userId))
  await revokeSessions(userId)
  await logActivity(actor.id, 'change_role', 'staff', userId, { from: target.role, to: role })
  revalidatePath('/admin/staff')
}

export async function updatePerson(formData: FormData) {
  const { target, actor } = await loadTarget(str(formData, 'userId'))
  const name = str(formData, 'name')
  if (name.length >= 2) await db.update(user).set({ name, updatedAt: new Date() }).where(eq(user.id, target.id))
  const salary = optNum(formData, 'salary')
  await db
    .update(profiles)
    .set({
      phone: optStr(formData, 'phone'),
      country: optStr(formData, 'country'),
      city: optStr(formData, 'city'),
      position: optStr(formData, 'position'),
      department: optStr(formData, 'department'),
      companyName: optStr(formData, 'companyName'),
      licenseNo: optStr(formData, 'licenseNo'),
      notes: optStr(formData, 'notes'),
      ...(isStaffRole(target.role) ? { salary: salary !== null ? String(salary) : null } : {}),
    })
    .where(eq(profiles.userId, target.id))
  await logActivity(actor.id, 'update', 'account', target.id)
  revalidatePath('/admin', 'layout')
}
