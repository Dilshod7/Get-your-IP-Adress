import 'server-only'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { loads } from '@/lib/db/schema'
import { geocode } from '@/lib/geo'
import { postLoadToChannel } from '@/lib/telegram'
import { logActivity } from '@/lib/accounts'

import { CURRENCIES } from '@/lib/currencies'

export const loadInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  cargoType: z.string().trim().max(80).optional().or(z.literal('')),
  weightT: z.coerce.number().min(0).max(200).optional(),
  origin: z.string().trim().min(2).max(160),
  destination: z.string().trim().min(2).max(160),
  pickupDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal('')),
  price: z.coerce.number().min(0).max(10_000_000).optional(),
  currency: z.enum(CURRENCIES).default('USD'),
  contactPhone: z.string().trim().max(40).optional().or(z.literal('')),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
})

export type LoadInput = z.infer<typeof loadInputSchema>

export async function createLoad(input: LoadInput, actor: { id: string; companyUserId: string | null }) {
  const [from, to] = await Promise.all([geocode(input.origin), geocode(input.destination)])
  const [row] = await db
    .insert(loads)
    .values({
      companyUserId: actor.companyUserId,
      title: input.title,
      cargoType: input.cargoType || null,
      weightT: input.weightT !== undefined ? String(input.weightT) : null,
      origin: input.origin,
      originLat: from?.lat ?? null,
      originLng: from?.lng ?? null,
      destination: input.destination,
      destLat: to?.lat ?? null,
      destLng: to?.lng ?? null,
      pickupDate: input.pickupDate || null,
      price: input.price !== undefined ? String(input.price) : null,
      currency: input.currency,
      contactPhone: input.contactPhone || null,
      notes: input.notes || null,
      status: 'open',
    })
    .returning()

  const messageId = await postLoadToChannel(row)
  if (messageId) {
    await db.update(loads).set({ telegramMessageId: messageId }).where(eq(loads.id, row.id))
  }
  await logActivity(actor.id, 'create', 'load', row.id, { title: row.title, telegram: Boolean(messageId) })
  return { ...row, telegramMessageId: messageId }
}
