import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { escapeHtml, sendMessage } from '@/lib/telegram'

/** Sends a Telegram message to a driver who has linked the bot; silently skips otherwise. */
export async function notifyDriver(userId: string, text: string, extra: Record<string, unknown> = {}) {
  const [p] = await db.select({ chat: profiles.telegramChatId }).from(profiles).where(eq(profiles.userId, userId)).limit(1)
  if (!p?.chat) return false
  const msg = await sendMessage(p.chat, escapeHtml(text), extra)
  return Boolean(msg)
}

/** Inline buttons the driver taps in Telegram to answer a load a dispatcher assigned to them. */
export function assignmentButtons(loadId: number) {
  return {
    inline_keyboard: [
      [
        { text: 'Qabul qilaman', callback_data: `ld:accept:${loadId}` },
        { text: 'Rad etaman', callback_data: `ld:decline:${loadId}` },
      ],
    ],
  }
}

export function progressButton(loadId: number, status: string) {
  if (status === 'accepted') return { inline_keyboard: [[{ text: 'Yo‘lga chiqdim', callback_data: `ld:go:${loadId}` }]] }
  if (status === 'in_transit') return { inline_keyboard: [[{ text: 'Yetkazib berdim', callback_data: `ld:done:${loadId}` }]] }
  return undefined
}
