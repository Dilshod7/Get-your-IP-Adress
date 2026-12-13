import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { profiles } from '@/lib/db/schema'
import { escapeHtml, sendMessage } from '@/lib/telegram'

/** Sends a Telegram message to a driver who has linked the bot; silently skips otherwise. */
export async function notifyDriver(userId: string, text: string) {
  const [p] = await db.select({ chat: profiles.telegramChatId }).from(profiles).where(eq(profiles.userId, userId)).limit(1)
  if (!p?.chat) return false
  const msg = await sendMessage(p.chat, escapeHtml(text))
  return Boolean(msg)
}
