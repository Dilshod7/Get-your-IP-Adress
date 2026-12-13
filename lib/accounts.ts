import 'server-only'
import { eq } from 'drizzle-orm'
import { randomBytes } from 'node:crypto'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { activityLog, session, user } from '@/lib/db/schema'

export function generatePassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = randomBytes(12)
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

export function generateLinkCode() {
  return randomBytes(4).toString('hex').toUpperCase()
}

/** Creates a credential account server-side (public sign-up is disabled). */
export async function createAccount(input: { name: string; email: string; password: string; role: string }) {
  const ctx = await auth.$context
  const email = input.email.trim().toLowerCase()
  const existing = await ctx.internalAdapter.findUserByEmail(email)
  if (existing) throw new Error('Bu email bilan foydalanuvchi allaqachon mavjud')
  const hashed = await ctx.password.hash(input.password)
  const created = await ctx.internalAdapter.createUser({ email, name: input.name, emailVerified: true }, { method: 'admin' })
  if (!created) throw new Error('Foydalanuvchi yaratilmadi')
  await ctx.internalAdapter.linkAccount({
    providerId: 'credential',
    accountId: created.id,
    password: hashed,
    userId: created.id,
  })
  await db.update(user).set({ role: input.role, status: 'active' }).where(eq(user.id, created.id))
  return created.id
}

export async function setAccountPassword(userId: string, password: string) {
  const ctx = await auth.$context
  const hashed = await ctx.password.hash(password)
  await ctx.internalAdapter.updatePassword(userId, hashed)
  await revokeSessions(userId)
}

export async function revokeSessions(userId: string) {
  await db.delete(session).where(eq(session.userId, userId))
}

export async function logActivity(
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | number | null,
  meta: Record<string, unknown> = {},
) {
  await db.insert(activityLog).values({
    actorId,
    action,
    entity,
    entityId: entityId === null ? null : String(entityId),
    meta,
  })
}
