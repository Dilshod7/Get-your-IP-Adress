import 'server-only'
import { cookies } from 'next/headers'
import { createHash } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { generateText, Output } from 'ai'
import { z } from 'zod'
import { db } from '@/lib/db'
import { translations } from '@/lib/db/schema'
import { en, type Dictionary } from './en'
import { uz } from './uz'
import { DEFAULT_LANG, findLanguage } from './languages'

export const DICT_VERSION = createHash('sha1').update(JSON.stringify(en)).digest('hex').slice(0, 12)

const STATIC: Record<string, Dictionary> = { en, uz }

export async function getLang() {
  const store = await cookies()
  const code = store.get('lang')?.value
  return findLanguage(code) ? (code as string) : DEFAULT_LANG
}

function merge(partial: Record<string, string>): Dictionary {
  const out = { ...en }
  for (const key of Object.keys(en) as (keyof Dictionary)[]) {
    const v = partial[key]
    if (typeof v === 'string' && v.trim()) out[key] = v
  }
  return out
}

/** Returns the cached dictionary, or English while a translation has not been generated yet. */
export async function getDictionary(lang?: string): Promise<{ lang: string; dict: Dictionary; rtl: boolean }> {
  const code = lang ?? (await getLang())
  const meta = findLanguage(code)
  const rtl = Boolean(meta?.rtl)
  if (STATIC[code]) return { lang: code, dict: STATIC[code], rtl }
  try {
    const [row] = await db
      .select({ dict: translations.dict })
      .from(translations)
      .where(and(eq(translations.lang, code), eq(translations.version, DICT_VERSION)))
      .limit(1)
    if (row) return { lang: code, dict: merge(row.dict), rtl }
  } catch (err) {
    console.error('[i18n] cache read failed', err)
  }
  return { lang: code, dict: en, rtl }
}

/** Generates (once) and caches a full-site translation for any supported language. */
export async function ensureTranslation(code: string) {
  const meta = findLanguage(code)
  if (!meta) throw new Error('Unsupported language')
  if (STATIC[code]) return
  const [row] = await db
    .select({ lang: translations.lang })
    .from(translations)
    .where(and(eq(translations.lang, code), eq(translations.version, DICT_VERSION)))
    .limit(1)
  if (row) return

  const { output } = await generateText({
    model: 'google/gemini-3.5-flash',
    output: Output.object({
      schema: z.object({ entries: z.array(z.object({ key: z.string(), value: z.string() })) }),
    }),
    system:
      'You are a professional localization specialist for a logistics and freight company website. Translate UI strings naturally and concisely. Keep the brand names "WayGo", "WayGo Logistics" and "Telegram" untranslated. Preserve punctuation like "…" and keep units (t, FTL, LTL, SOS, GPS, CRM).',
    prompt: `Translate every value of this JSON object from English to ${meta.name} (${meta.native}). Return one entry per key with the exact same key.\n\n${JSON.stringify(en)}`,
  })

  const dict: Record<string, string> = {}
  for (const e of output.entries) dict[e.key] = e.value

  await db
    .insert(translations)
    .values({ lang: code, version: DICT_VERSION, dict })
    .onConflictDoNothing()
}
