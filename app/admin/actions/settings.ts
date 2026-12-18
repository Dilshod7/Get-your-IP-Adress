'use server'

import { headers } from 'next/headers'
import { assertStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { tg, sendMessage, webhookSecret } from '@/lib/telegram'
import type { ActionState } from '@/lib/action-utils'

import { SITE_ORIGIN } from '@/lib/site'

async function publicOrigin() {
  // Production always registers the canonical public domain: one-off deployment URLs sit behind Vercel login and answer Telegram with 401.
  if (process.env.VERCEL_ENV === 'production') return SITE_ORIGIN
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return host ? `${proto}://${host}` : null
}

export async function connectTelegramWebhook(): Promise<ActionState> {
  let actor
  try {
    actor = await assertStaff('settings')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const secret = webhookSecret()
  const origin = await publicOrigin()
  if (!secret || !origin) return { error: 'TELEGRAM_BOT_TOKEN yoki sayt manzili topilmadi.' }
  const ok = await tg('setWebhook', {
    url: `${origin}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ['message', 'edited_message', 'callback_query'],
    drop_pending_updates: true,
  })
  if (!ok) return { error: 'Telegram webhookni qabul qilmadi. Bot tokenini tekshiring.' }
  await tg('setMyCommands', {
    commands: [
      { command: 'start', description: 'Boshlash va yordam' },
      { command: 'link', description: 'Akkauntni ulash: /link KOD' },
      { command: 'bugun', description: 'Bugungi kirim-chiqim' },
      { command: 'hafta', description: 'Haftalik hisobot' },
      { command: 'oy', description: 'Oylik hisobot' },
      { command: 'kirim', description: 'Kirim qo‘shish: /kirim 500 izoh' },
      { command: 'chiqim', description: 'Chiqim qo‘shish: /chiqim 80 yoqilg‘i' },
      { command: 'yordam', description: 'Dispetcherga yordam so‘rovi' },
    ],
  })
  await logActivity(actor.id, 'connect', 'telegram', null, { origin })
  return { ok: `Telegram bot ulandi: ${origin}/api/telegram/webhook` }
}

export async function sendChannelTest(): Promise<ActionState> {
  try {
    await assertStaff('settings')
  } catch {
    return { error: 'Bu amal uchun ruxsat yo‘q.' }
  }
  const channel = process.env.TELEGRAM_CHANNEL_ID
  if (!channel) return { error: 'TELEGRAM_CHANNEL_ID sozlanmagan.' }
  const msg = await sendMessage(channel, '<b>WayGo Logistics</b> — kanal ulanishi tekshirildi.')
  return msg ? { ok: 'Test xabar kanalga yuborildi.' } : { error: 'Xabar yuborilmadi. Bot kanalda administrator ekanini tekshiring.' }
}
