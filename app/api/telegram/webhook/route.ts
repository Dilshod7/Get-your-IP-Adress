import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { and, eq, isNull, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { profiles, supportTickets, transactions, trucks, user } from '@/lib/db/schema'
import { escapeHtml, sendMessage, tg, webhookSecret } from '@/lib/telegram'
import { progressButton } from '@/lib/notify'
import { advanceDriverLoad, respondToAssignment } from '@/lib/load-flow'
import { geocode } from '@/lib/geo'
import { driverEarnings, nearbyLoads, type NearbyLoad } from '@/lib/driver-data'
import { updateTruckPosition } from '@/lib/fleet'
import { generateLinkCode, logActivity } from '@/lib/accounts'
import { CURRENCIES } from '@/lib/currencies'
import { CONTACT_PHONE } from '@/lib/contact'
import { RANGE_LABELS, type Range } from '@/lib/finance'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

type TgMessage = {
  message_id: number
  chat: { id: number; type: string }
  text?: string
  location?: { latitude: number; longitude: number; heading?: number }
}
type CallbackQuery = { id: string; from: { id: number }; message?: { chat: { id: number } }; data?: string }
type Update = { update_id: number; message?: TgMessage; edited_message?: TgMessage; callback_query?: CallbackQuery }

const seen: number[] = []
const linkAttempts = new Map<number, number[]>()

const KEYBOARD = {
  keyboard: [
    [{ text: 'Joylashuvimni yuborish', request_location: true }],
    [{ text: '/bugun' }, { text: '/hafta' }, { text: '/oy' }],
    [{ text: '/yordam' }],
  ],
  resize_keyboard: true,
}

const HELP = [
  '<b>WayGo Logistics · haydovchi boti</b>',
  '',
  'Turgan shahringiz nomini yozing yoki joylashuvingizni yuboring — yaqin atrofdagi yuklar ro‘yxatini ko‘rasiz.',
  '',
  '<b>Akkauntni ulash:</b> /link KOD (kod kabinetingizda)',
  '<b>Kirim:</b> /kirim 500 reys to‘lovi',
  '<b>Chiqim:</b> /chiqim 80 yoqilg‘i',
  '<b>Hisobot:</b> /bugun · /hafta · /oy',
  '<b>Yordam:</b> /yordam mashina nosoz, tormoz ishlamayapti',
].join('\n')

function authorized(req: Request) {
  const expected = webhookSecret()
  const got = req.headers.get('x-telegram-bot-api-secret-token')
  if (!expected || !got) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(got)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function findDriver(chatId: number) {
  const [row] = await db
    .select({ id: user.id, name: user.name })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.userId))
    .where(and(eq(profiles.telegramChatId, String(chatId)), eq(user.role, 'driver'), eq(user.status, 'active')))
    .limit(1)
  return row ?? null
}

async function driverTruck(driverId: string) {
  const [t] = await db
    .select()
    .from(trucks)
    .where(and(eq(trucks.driverUserId, driverId), isNull(trucks.archivedAt)))
    .limit(1)
  return t ?? null
}

function formatLoads(items: NearbyLoad[], place: string) {
  if (items.length === 0) return `<b>${escapeHtml(place)}</b> yaqinida hozircha ochiq yuk yo‘q.`
  const lines = items.map((l) => {
    const bits = [
      `<b>#${l.id}</b> ${escapeHtml(l.origin)} → ${escapeHtml(l.destination)}`,
      [l.cargoType, l.weightT ? `${l.weightT} t` : null, l.pickupDate].filter(Boolean).map((x) => escapeHtml(String(x))).join(' · '),
      [l.price ? `${l.price} ${l.currency}` : null, l.distanceKm !== null ? `${Math.round(l.distanceKm)} km uzoqlikda` : null, CONTACT_PHONE]
        .filter(Boolean)
        .join(' · '),
    ]
    return bits.filter(Boolean).join('\n')
  })
  return `<b>${escapeHtml(place)}</b> atrofidagi yuklar:\n\n${lines.join('\n\n')}`
}

async function report(chatId: number, driverId: string, range: Exclude<Range, 'all'>) {
  const rows = await driverEarnings(driverId, range)
  if (rows.length === 0) return sendMessage(chatId, `${RANGE_LABELS[range]}: yozuvlar yo‘q.`)
  const lines = rows.map(
    (r) => `<b>${r.currency}</b>\nKirim: ${r.income.toFixed(2)}\nChiqim: ${r.expense.toFixed(2)}\nSof: ${(r.income - r.expense).toFixed(2)}`,
  )
  return sendMessage(chatId, `<b>Hisobot · ${RANGE_LABELS[range]}</b>\n\n${lines.join('\n\n')}`)
}

function categoryFor(text: string) {
  const t = text.toLowerCase()
  if (/yoqilg|benzin|dizel|solyarka|fuel/.test(t)) return 'Yoqilg‘i'
  if (/yo['‘’`]?l to|toll|platon|bojxona/.test(t)) return 'Yo‘l to‘lovi'
  if (/ta['‘’`]?mir|remont|ehtiyot|shina/.test(t)) return 'Ta’mirlash'
  if (/ovqat|taom|food/.test(t)) return 'Ovqat'
  if (/jarima|shtraf|fine/.test(t)) return 'Jarima'
  return null
}

async function handleMoney(chatId: number, driverId: string, kind: 'income' | 'expense', args: string) {
  const parts = args.trim().split(/\s+/).filter(Boolean)
  const amount = Number((parts.shift() ?? '').replace(',', '.'))
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    return sendMessage(chatId, `Summani kiriting. Masalan: /${kind === 'income' ? 'kirim 500 reys' : 'chiqim 80 yoqilg‘i'}`)
  }
  let currency = 'USD'
  if (parts[0] && (CURRENCIES as readonly string[]).includes(parts[0].toUpperCase())) currency = parts.shift()!.toUpperCase()
  const note = parts.join(' ').slice(0, 200)
  const category = kind === 'income' ? 'Reys to‘lovi' : (categoryFor(note) ?? 'Boshqa chiqim')
  const [row] = await db
    .insert(transactions)
    .values({ kind, category, amount: String(amount), currency, description: note || null, driverUserId: driverId, createdBy: driverId, source: 'telegram' })
    .returning({ id: transactions.id })
  await logActivity(driverId, 'create', 'transaction', row.id, { kind, amount, currency, via: 'telegram' })
  return sendMessage(chatId, `${kind === 'income' ? 'Kirim' : 'Chiqim'} saqlandi: <b>${amount} ${currency}</b> · ${escapeHtml(category)}`)
}

async function handleLink(chatId: number, code: string) {
  const now = Date.now()
  const recent = (linkAttempts.get(chatId) ?? []).filter((t) => now - t < 10 * 60 * 1000)
  if (recent.length >= 5) return sendMessage(chatId, 'Juda ko‘p urinish. Biroz kutib qayta urinib ko‘ring.')
  recent.push(now)
  linkAttempts.set(chatId, recent)

  const clean = code.trim().toUpperCase()
  if (!/^[A-F0-9]{8}$/.test(clean)) return sendMessage(chatId, 'Kod noto‘g‘ri. Kabinetingizdagi 8 belgili kodni kiriting: /link KOD')
  const [row] = await db
    .select({ userId: profiles.userId, name: user.name })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.userId))
    .where(and(eq(profiles.telegramLinkCode, clean), eq(user.role, 'driver'), eq(user.status, 'active')))
    .limit(1)
  if (!row) return sendMessage(chatId, 'Kod noto‘g‘ri yoki eskirgan.')

  await db.update(profiles).set({ telegramChatId: null }).where(and(eq(profiles.telegramChatId, String(chatId)), ne(profiles.userId, row.userId)))
  await db.update(profiles).set({ telegramChatId: String(chatId), telegramLinkCode: generateLinkCode() }).where(eq(profiles.userId, row.userId))
  await logActivity(row.userId, 'link', 'telegram', row.userId)
  return sendMessage(chatId, `Akkaunt ulandi, ${escapeHtml(row.name)}!\n\n${HELP}`, { reply_markup: KEYBOARD })
}

async function handleHelpRequest(chatId: number, driver: { id: string; name: string }, text: string) {
  const message = text.trim().slice(0, 1000)
  if (!message) return sendMessage(chatId, 'Muammoni yozing. Masalan: /yordam dvigatel qizib ketdi, yo‘lda turibman')
  const truck = await driverTruck(driver.id)
  const kind = /avariya|to['‘’`]?qnash|accident/i.test(message) ? 'accident' : /nosoz|buzil|ishlamay|shina|dvigatel|tormoz|remont|ta['‘’`]?mir/i.test(message) ? 'breakdown' : 'help'
  const [row] = await db
    .insert(supportTickets)
    .values({ driverUserId: driver.id, truckId: truck?.id ?? null, kind, message, lat: truck?.lat ?? null, lng: truck?.lng ?? null, source: 'telegram' })
    .returning({ id: supportTickets.id })
  if (truck && kind === 'breakdown') await db.update(trucks).set({ status: 'maintenance' }).where(eq(trucks.id, truck.id))
  await logActivity(driver.id, 'create', 'ticket', row.id, { kind, via: 'telegram' })
  return sendMessage(chatId, `So‘rovingiz dispetcherlarga yuborildi (#${row.id}). Javob shu yerga keladi.`)
}

async function handleLocation(chatId: number, msg: TgMessage, edited: boolean) {
  const loc = msg.location!
  const driver = await findDriver(chatId)
  if (driver) {
    const truck = await driverTruck(driver.id)
    if (truck) await updateTruckPosition(truck.id, { lat: loc.latitude, lng: loc.longitude, heading: loc.heading })
  }
  if (edited) return
  const items = await nearbyLoads({ lat: loc.latitude, lng: loc.longitude })
  return sendMessage(chatId, formatLoads(items, 'Joylashuvingiz'), { reply_markup: KEYBOARD })
}

async function handleText(chatId: number, text: string) {
  if (text.startsWith('/')) {
    const [rawCmd, ...rest] = text.split(/\s+/)
    const cmd = rawCmd.slice(1).split('@')[0].toLowerCase()
    const args = rest.join(' ')
    // The portal's "Start the bot" button opens t.me/<bot>?start=CODE, which arrives here as "/start CODE".
    if (cmd === 'start' && args.trim()) return handleLink(chatId, args)
    if (cmd === 'start' || cmd === 'help') return sendMessage(chatId, HELP, { reply_markup: KEYBOARD })
    if (cmd === 'link') return handleLink(chatId, args)

    const driver = await findDriver(chatId)
    if (!driver) return sendMessage(chatId, 'Avval akkauntni ulang: /link KOD. Kod haydovchi kabinetida ko‘rsatilgan.')
    if (cmd === 'kirim') return handleMoney(chatId, driver.id, 'income', args)
    if (cmd === 'chiqim') return handleMoney(chatId, driver.id, 'expense', args)
    if (cmd === 'bugun') return report(chatId, driver.id, 'day')
    if (cmd === 'hafta') return report(chatId, driver.id, 'week')
    if (cmd === 'oy') return report(chatId, driver.id, 'month')
    if (cmd === 'yordam' || cmd === 'sos') return handleHelpRequest(chatId, driver, args)
    return sendMessage(chatId, HELP)
  }

  const point = await geocode(text)
  if (!point) return sendMessage(chatId, 'Bu joy topilmadi. Shahar nomini aniqroq yozing (masalan: Toshkent yoki Almaty, Qozog‘iston).')
  const items = await nearbyLoads(point)
  return sendMessage(chatId, formatLoads(items, text.slice(0, 60)), { reply_markup: KEYBOARD })
}

const FLOW_ERRORS: Record<string, string> = {
  not_found: 'Bu yuk sizga biriktirilmagan.',
  not_available: 'Bu yuk holati allaqachon o‘zgargan.',
  docs_missing: 'Yukni qabul qilish uchun avval kabinetda haydovchilik guvohnomasi, sug‘urta va rasmingizni yuklang.',
}

async function handleCallback(cb: CallbackQuery) {
  const chatId = cb.message?.chat.id ?? cb.from.id
  const answer = (text: string) => tg('answerCallbackQuery', { callback_query_id: cb.id, text, show_alert: text.length > 40 })
  const m = /^ld:(accept|decline|go|done):(\d+)$/.exec(cb.data ?? '')
  const driver = await findDriver(cb.from.id)
  if (!m || !driver) return answer('Avval akkauntni ulang: /link KOD')
  const loadId = Number(m[2])

  const result = m[1] === 'accept' || m[1] === 'decline' ? await respondToAssignment(loadId, driver.id, m[1]) : await advanceDriverLoad(loadId, driver.id)
  if (!result.ok) return answer(FLOW_ERRORS[result.error] ?? 'Amalni bajarib bo‘lmadi.')

  await answer('Saqlandi')
  const label = `#${loadId} ${escapeHtml(result.load.origin)} → ${escapeHtml(result.load.destination)}`
  const text =
    result.status === 'accepted'
      ? `Yuk ${label} qabul qilindi. Yo‘lga chiqqach tugmani bosing.`
      : result.status === 'in_transit'
        ? `Yuk ${label} yo‘lda. Joylashuvingizni yuboring (Live Location) — yuk egasi kuzatadi.`
        : result.status === 'delivered'
          ? `Yuk ${label} yetkazildi. Rahmat!`
          : `Yuk ${label} rad etildi. Dispetcher boshqa mashina biriktiradi.`
  return sendMessage(chatId, text, { reply_markup: progressButton(loadId, result.status) ?? KEYBOARD })
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const update = (await req.json().catch(() => null)) as Update | null
  if (!update) return NextResponse.json({ ok: true })

  if (seen.includes(update.update_id)) return NextResponse.json({ ok: true })
  seen.push(update.update_id)
  if (seen.length > 200) seen.shift()

  if (update.callback_query) {
    try {
      await handleCallback(update.callback_query)
    } catch (err) {
      console.error('[telegram] callback failed', err)
    }
    return NextResponse.json({ ok: true })
  }

  const edited = Boolean(update.edited_message)
  const msg = update.message ?? update.edited_message
  if (!msg || msg.chat.type !== 'private') return NextResponse.json({ ok: true })

  try {
    if (msg.location) await handleLocation(msg.chat.id, msg, edited)
    else if (msg.text && !edited) await handleText(msg.chat.id, msg.text.slice(0, 500))
  } catch (err) {
    console.error('[telegram] update failed', err)
  }
  return NextResponse.json({ ok: true })
}
