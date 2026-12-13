'use server'

import { timingSafeEqual } from 'node:crypto'
import { inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { profiles, user } from '@/lib/db/schema'
import { STAFF_ROLES } from '@/lib/rbac'
import { createAccount, logActivity } from '@/lib/accounts'

export type SetupState = { error?: string; ok?: boolean }

const schema = z.object({
  key: z.string().trim().min(1),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10).max(128),
})

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export async function createFirstAdmin(_prev: SetupState, formData: FormData): Promise<SetupState> {
  const parsed = schema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: 'Maydonlarni tekshiring (parol kamida 10 belgi).' }

  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret || !safeEqual(parsed.data.key, secret)) return { error: 'Sozlash kaliti noto‘g‘ri.' }

  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(user)
    .where(inArray(user.role, [...STAFF_ROLES]))
  if ((row?.n ?? 0) > 0) return { error: 'Administrator allaqachon yaratilgan.' }

  try {
    const id = await createAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      role: 'super_admin',
    })
    await db.insert(profiles).values({ userId: id, position: 'Bosh administrator', department: 'Boshqaruv', hiredAt: new Date() })
    await logActivity(id, 'bootstrap', 'staff', id, { role: 'super_admin' })
  } catch (err) {
    console.error('[setup] failed', err)
    return { error: 'Akkaunt yaratilmadi. Email band bo‘lishi mumkin.' }
  }
  return { ok: true }
}
