'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { transactions } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { CURRENCIES } from '@/lib/currencies'
import { str, type ActionState } from '@/lib/action-utils'

const schema = z.object({
  kind: z.enum(['income', 'expense']),
  category: z.string().trim().min(2).max(60),
  amount: z.coerce.number().positive().max(100_000_000),
  currency: z.enum(CURRENCIES),
  description: z.string().trim().max(300).optional(),
  driverUserId: z.string().trim().max(64).optional(),
})

export async function addTransaction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('finance')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const parsed = schema.safeParse({
    kind: str(fd, 'kind'),
    category: str(fd, 'category'),
    amount: str(fd, 'amount'),
    currency: str(fd, 'currency') || 'USD',
    description: str(fd, 'description') || undefined,
    driverUserId: str(fd, 'driverUserId') || undefined,
  })
  if (!parsed.success) return { error: 'Summa va toifani to‘g‘ri kiriting.' }
  const d = parsed.data
  const [row] = await db
    .insert(transactions)
    .values({
      kind: d.kind,
      category: d.category,
      amount: String(d.amount),
      currency: d.currency,
      description: d.description ?? null,
      driverUserId: d.driverUserId ?? null,
      createdBy: actor.id,
      source: 'panel',
    })
    .returning({ id: transactions.id })
  await logActivity(actor.id, 'create', 'transaction', row.id, { kind: d.kind, amount: d.amount, currency: d.currency })
  revalidatePath('/admin', 'layout')
  return { ok: 'Yozuv saqlandi.' }
}

export async function deleteTransaction(formData: FormData) {
  const actor = await assertStaff('finance')
  const id = Number(str(formData, 'id'))
  await db.delete(transactions).where(eq(transactions.id, id))
  await logActivity(actor.id, 'delete', 'transaction', id)
  revalidatePath('/admin', 'layout')
}
