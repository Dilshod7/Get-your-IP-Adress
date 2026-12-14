'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { loads, supportTickets, transactions, trucks } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { createLoad, loadInputSchema } from '@/lib/loads'
import { logActivity } from '@/lib/accounts'
import { advanceDriverLoad, respondToAssignment } from '@/lib/load-flow'
import { CURRENCIES } from '@/lib/currencies'
import { str, type ActionState } from '@/lib/action-utils'

async function requireRoleAction(role: 'driver' | 'company') {
  const me = await getCurrentUser()
  if (!me || me.role !== role) throw new Error('Unauthorized')
  return me
}

const moneySchema = z.object({
  kind: z.enum(['income', 'expense']),
  category: z.string().trim().min(2).max(60),
  amount: z.coerce.number().positive().max(100_000_000),
  currency: z.enum(CURRENCIES),
  description: z.string().trim().max(200).optional(),
})

export async function addDriverTransaction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let me
  try {
    me = await requireRoleAction('driver')
  } catch {
    return { error: 'Unauthorized' }
  }
  const parsed = moneySchema.safeParse({
    kind: str(fd, 'kind'),
    category: str(fd, 'category'),
    amount: str(fd, 'amount'),
    currency: str(fd, 'currency') || 'USD',
    description: str(fd, 'description') || undefined,
  })
  if (!parsed.success) return { error: 'invalid' }
  const d = parsed.data
  const [row] = await db
    .insert(transactions)
    .values({ kind: d.kind, category: d.category, amount: String(d.amount), currency: d.currency, description: d.description ?? null, driverUserId: me.id, createdBy: me.id, source: 'portal' })
    .returning({ id: transactions.id })
  await logActivity(me.id, 'create', 'transaction', row.id, { kind: d.kind, via: 'portal' })
  revalidatePath('/portal')
  return { ok: 'saved' }
}

export async function sendHelpRequest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let me
  try {
    me = await requireRoleAction('driver')
  } catch {
    return { error: 'Unauthorized' }
  }
  const message = str(fd, 'message').slice(0, 1000)
  if (message.length < 3) return { error: 'invalid' }
  const [truck] = await db
    .select()
    .from(trucks)
    .where(and(eq(trucks.driverUserId, me.id), isNull(trucks.archivedAt)))
    .limit(1)
  const [row] = await db
    .insert(supportTickets)
    .values({ driverUserId: me.id, truckId: truck?.id ?? null, kind: 'help', message, lat: truck?.lat ?? null, lng: truck?.lng ?? null, source: 'portal' })
    .returning({ id: supportTickets.id })
  await logActivity(me.id, 'create', 'ticket', row.id, { via: 'portal' })
  revalidatePath('/portal')
  return { ok: 'sent' }
}

export async function requestLoad(fd: FormData) {
  const me = await requireRoleAction('driver')
  const loadId = Number(str(fd, 'loadId'))
  const [load] = await db.select().from(loads).where(and(eq(loads.id, loadId), eq(loads.status, 'open'), isNull(loads.archivedAt))).limit(1)
  if (!load) return
  const [truck] = await db.select().from(trucks).where(and(eq(trucks.driverUserId, me.id), isNull(trucks.archivedAt))).limit(1)
  await db.insert(supportTickets).values({
    driverUserId: me.id,
    truckId: truck?.id ?? null,
    kind: 'load_request',
    message: `Yuk #${load.id} so‘raldi: ${load.origin} → ${load.destination} (${load.title})`,
    lat: truck?.lat ?? null,
    lng: truck?.lng ?? null,
    source: 'portal',
  })
  await logActivity(me.id, 'request', 'load', load.id)
  revalidatePath('/portal')
}

export async function respondToLoad(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let me
  try {
    me = await requireRoleAction('driver')
  } catch {
    return { error: 'unauthorized' }
  }
  const action = str(fd, 'action') === 'decline' ? 'decline' : 'accept'
  const result = await respondToAssignment(Number(str(fd, 'loadId')), me.id, action)
  revalidatePath('/portal')
  return result.ok ? { ok: result.status } : { error: result.error }
}

export async function advanceLoad(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let me
  try {
    me = await requireRoleAction('driver')
  } catch {
    return { error: 'unauthorized' }
  }
  const result = await advanceDriverLoad(Number(str(fd, 'loadId')), me.id)
  revalidatePath('/portal')
  return result.ok ? { ok: result.status } : { error: result.error }
}

export async function publishCompanyLoad(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let me
  try {
    me = await requireRoleAction('company')
  } catch {
    return { error: 'Unauthorized' }
  }
  const parsed = loadInputSchema.safeParse(Object.fromEntries(fd))
  if (!parsed.success) return { error: 'invalid' }
  await createLoad(parsed.data, { id: me.id, companyUserId: me.id })
  revalidatePath('/portal')
  return { ok: 'published' }
}
