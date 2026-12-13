'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { requireStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import type { ActionState } from '@/lib/action-utils'

const schema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(10, 'Yangi parol kamida 10 belgidan iborat bo‘lsin.').max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: 'Yangi parol va tasdiq bir xil emas.', path: ['confirmPassword'] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: 'Yangi parol eskisidan farq qilsin.', path: ['newPassword'] })

export async function changeOwnPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireStaff()
  const parsed = schema.safeParse({
    currentPassword: fd.get('currentPassword'),
    newPassword: fd.get('newPassword'),
    confirmPassword: fd.get('confirmPassword'),
  })
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Maydonlarni tekshiring.' }

  try {
    await auth.api.changePassword({
      body: { currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword },
      headers: await headers(),
    })
  } catch {
    return { error: 'Joriy parol noto‘g‘ri.' }
  }
  await logActivity(me.id, 'change-password', 'staff', me.id)
  return { ok: 'Parol almashtirildi. Keyingi kirishda yangi paroldan foydalaning.' }
}
