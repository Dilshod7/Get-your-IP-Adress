import 'server-only'
import { createHmac } from 'node:crypto'
import { CONTACT_PHONE, TELEGRAM_CHANNEL_URL } from '@/lib/contact'

const API = 'https://api.telegram.org'

export function telegramConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN)
}

/** Secret Telegram must echo in X-Telegram-Bot-Api-Secret-Token; derived so no extra env var is needed. */
export function webhookSecret() {
  const base = process.env.BETTER_AUTH_SECRET
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!base || !token) return null
  return createHmac('sha256', base).update(`tg-webhook:${token}`).digest('hex').slice(0, 48)
}

export async function tg<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) return null
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    })
    const data = (await res.json()) as { ok: boolean; result?: T; description?: string }
    if (!data.ok) {
      console.error(`[telegram] ${method} failed:`, data.description)
      return null
    }
    return data.result ?? null
  } catch (err) {
    console.error(`[telegram] ${method} error`, err)
    return null
  }
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function sendMessage(chatId: string | number, text: string, extra: Record<string, unknown> = {}) {
  return tg<{ message_id: number }>('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  })
}

type LoadForPost = {
  id: number
  title: string
  cargoType: string | null
  weightT: string | null
  origin: string
  destination: string
  pickupDate: string | null
  price: string | null
  currency: string
  contactPhone: string | null
}

export function formatLoad(l: LoadForPost) {
  const lines = [
    `<b>WayGo · Yangi yuk #${l.id}</b> / New load`,
    '',
    `<b>${escapeHtml(l.title)}</b>`,
    `<b>Yo‘nalish:</b> ${escapeHtml(l.origin)} → ${escapeHtml(l.destination)}`,
  ]
  if (l.cargoType) lines.push(`<b>Turi:</b> ${escapeHtml(l.cargoType)}`)
  if (l.weightT) lines.push(`<b>Og‘irlik:</b> ${l.weightT} t`)
  if (l.pickupDate) lines.push(`<b>Yuklash:</b> ${l.pickupDate}`)
  if (l.price) lines.push(`<b>Narx:</b> ${l.price} ${l.currency}`)
  lines.push(`<b>Aloqa:</b> ${CONTACT_PHONE}`)
  lines.push(`<b>Kanal:</b> ${TELEGRAM_CHANNEL_URL}`)
  lines.push('', '#WayGo #yuk #cargo')
  return lines.join('\n')
}

/** Publishes a load to the configured Telegram channel; returns the message id when it was posted. */
export async function postLoadToChannel(load: LoadForPost) {
  const channel = process.env.TELEGRAM_CHANNEL_ID
  if (!channel) return null
  const msg = await sendMessage(channel, formatLoad(load))
  return msg ? String(msg.message_id) : null
}
