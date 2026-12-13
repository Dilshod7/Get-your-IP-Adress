import ExcelJS from 'exceljs'
import { desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { activityLog, applications, loads, profiles, supportTickets, transactions, trucks, user, workshops } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { can, ROLE_LABELS, STAFF_ROLES, type Permission, type Role } from '@/lib/rbac'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Sheet = { title: string; columns: { header: string; key: string; width: number }[]; rows: Record<string, unknown>[] }

const ENTITY_PERMISSION: Record<string, Permission> = {
  applications: 'crm',
  staff: 'staff',
  drivers: 'drivers',
  companies: 'companies',
  trucks: 'trucks',
  loads: 'loads',
  transactions: 'finance',
  tickets: 'tickets',
  workshops: 'workshops',
  activity: 'archive',
}

const iso = (d: Date | null | undefined) => (d ? d.toISOString().replace('T', ' ').slice(0, 19) : '')
const num = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? '' : Number(v))

async function peopleSheet(title: string, roles: string[], extra: 'staff' | 'driver' | 'company'): Promise<Sheet> {
  const rows = await db
    .select({ u: user, p: profiles })
    .from(user)
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(inArray(user.role, roles))
    .orderBy(desc(user.createdAt))
  return {
    title,
    columns: [
      { header: 'ID', key: 'id', width: 28 },
      { header: 'Ism', key: 'name', width: 26 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Rol', key: 'role', width: 22 },
      { header: 'Holat', key: 'status', width: 12 },
      { header: 'Telefon', key: 'phone', width: 18 },
      { header: 'Davlat', key: 'country', width: 16 },
      { header: 'Shahar', key: 'city', width: 16 },
      ...(extra === 'staff'
        ? [
            { header: 'Lavozim', key: 'position', width: 20 },
            { header: 'Bo‘lim', key: 'department', width: 18 },
            { header: 'Maosh', key: 'salary', width: 12 },
          ]
        : []),
      ...(extra === 'driver' ? [{ header: 'Guvohnoma', key: 'licenseNo', width: 18 }] : []),
      ...(extra === 'company' ? [{ header: 'Kompaniya', key: 'companyName', width: 26 }] : []),
      { header: 'Izoh', key: 'notes', width: 30 },
      { header: 'Yaratilgan', key: 'createdAt', width: 20 },
      { header: 'Arxivlangan', key: 'archivedAt', width: 20 },
    ],
    rows: rows.map(({ u, p }) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: ROLE_LABELS[u.role as Role] ?? u.role,
      status: u.status,
      phone: p?.phone ?? '',
      country: p?.country ?? '',
      city: p?.city ?? '',
      position: p?.position ?? '',
      department: p?.department ?? '',
      salary: num(p?.salary),
      licenseNo: p?.licenseNo ?? '',
      companyName: p?.companyName ?? '',
      notes: p?.notes ?? '',
      createdAt: iso(u.createdAt),
      archivedAt: iso(p?.archivedAt),
    })),
  }
}

async function buildSheet(entity: string): Promise<Sheet> {
  switch (entity) {
    case 'applications': {
      const rows = await db.select().from(applications).orderBy(desc(applications.createdAt))
      return {
        title: 'CRM so‘rovlar',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Turi', key: 'type', width: 12 },
          { header: 'Ism', key: 'fullName', width: 26 },
          { header: 'Kompaniya', key: 'companyName', width: 26 },
          { header: 'Email', key: 'email', width: 30 },
          { header: 'Telefon', key: 'phone', width: 18 },
          { header: 'Davlat', key: 'country', width: 16 },
          { header: 'Shahar', key: 'city', width: 16 },
          { header: 'Holat', key: 'status', width: 12 },
          { header: 'Ma’lumotlar', key: 'details', width: 40 },
          { header: 'Xabar', key: 'message', width: 40 },
          { header: 'Yuborilgan', key: 'createdAt', width: 20 },
          { header: 'Ko‘rib chiqilgan', key: 'reviewedAt', width: 20 },
        ],
        rows: rows.map((a) => ({
          ...a,
          companyName: a.companyName ?? '',
          country: a.country ?? '',
          city: a.city ?? '',
          message: a.message ?? '',
          details: Object.entries(a.details)
            .map(([k, v]) => `${k}: ${v}`)
            .join('; '),
          createdAt: iso(a.createdAt),
          reviewedAt: iso(a.reviewedAt),
        })),
      }
    }
    case 'staff':
      return peopleSheet('Xodimlar', [...STAFF_ROLES], 'staff')
    case 'drivers':
      return peopleSheet('Haydovchilar', ['driver'], 'driver')
    case 'companies':
      return peopleSheet('Kompaniyalar', ['company'], 'company')
    case 'trucks': {
      const rows = await db.select({ t: trucks, driver: user.name }).from(trucks).leftJoin(user, eq(user.id, trucks.driverUserId)).orderBy(desc(trucks.createdAt))
      return {
        title: 'Mashinalar',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Raqam', key: 'plate', width: 14 },
          { header: 'Model', key: 'model', width: 20 },
          { header: 'Tirkama', key: 'trailerType', width: 18 },
          { header: 'Sig‘im (t)', key: 'capacityT', width: 12 },
          { header: 'Haydovchi', key: 'driver', width: 24 },
          { header: 'Holat', key: 'status', width: 14 },
          { header: 'Kenglik', key: 'lat', width: 12 },
          { header: 'Uzunlik', key: 'lng', width: 12 },
          { header: 'Tezlik', key: 'speedKmh', width: 10 },
          { header: 'Kameralar soni', key: 'cams', width: 14 },
          { header: 'Joylashuv vaqti', key: 'positionAt', width: 20 },
          { header: 'Arxivlangan', key: 'archivedAt', width: 20 },
        ],
        rows: rows.map(({ t, driver }) => ({
          ...t,
          capacityT: num(t.capacityT),
          driver: driver ?? '',
          lat: t.lat ?? '',
          lng: t.lng ?? '',
          speedKmh: t.speedKmh ?? '',
          cams: t.cameras.length,
          positionAt: iso(t.positionAt),
          archivedAt: iso(t.archivedAt),
        })),
      }
    }
    case 'loads': {
      const rows = await db.select({ l: loads, driver: user.name, plate: trucks.plate }).from(loads).leftJoin(user, eq(user.id, loads.driverUserId)).leftJoin(trucks, eq(trucks.id, loads.truckId)).orderBy(desc(loads.createdAt))
      return {
        title: 'Yuklar',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Nomi', key: 'title', width: 28 },
          { header: 'Yuk turi', key: 'cargoType', width: 18 },
          { header: 'Og‘irlik (t)', key: 'weightT', width: 12 },
          { header: 'Qayerdan', key: 'origin', width: 26 },
          { header: 'Qayerga', key: 'destination', width: 26 },
          { header: 'Yuklash sanasi', key: 'pickupDate', width: 14 },
          { header: 'Narx', key: 'price', width: 12 },
          { header: 'Valyuta', key: 'currency', width: 10 },
          { header: 'Holat', key: 'status', width: 14 },
          { header: 'Mashina', key: 'plate', width: 14 },
          { header: 'Haydovchi', key: 'driver', width: 24 },
          { header: 'E’lon qilingan', key: 'createdAt', width: 20 },
          { header: 'Yetkazilgan', key: 'deliveredAt', width: 20 },
          { header: 'Arxivlangan', key: 'archivedAt', width: 20 },
        ],
        rows: rows.map(({ l, driver, plate }) => ({
          ...l,
          cargoType: l.cargoType ?? '',
          weightT: num(l.weightT),
          pickupDate: l.pickupDate ?? '',
          price: num(l.price),
          plate: plate ?? '',
          driver: driver ?? '',
          createdAt: iso(l.createdAt),
          deliveredAt: iso(l.deliveredAt),
          archivedAt: iso(l.archivedAt),
        })),
      }
    }
    case 'transactions': {
      const rows = await db.select({ t: transactions, driver: user.name }).from(transactions).leftJoin(user, eq(user.id, transactions.driverUserId)).orderBy(desc(transactions.occurredAt))
      return {
        title: 'Kirim-chiqim',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Sana', key: 'occurredAt', width: 20 },
          { header: 'Turi', key: 'kind', width: 10 },
          { header: 'Toifa', key: 'category', width: 20 },
          { header: 'Summa', key: 'amount', width: 14 },
          { header: 'Valyuta', key: 'currency', width: 10 },
          { header: 'Haydovchi', key: 'driver', width: 24 },
          { header: 'Izoh', key: 'description', width: 36 },
          { header: 'Manba', key: 'source', width: 12 },
        ],
        rows: rows.map(({ t, driver }) => ({
          ...t,
          kind: t.kind === 'income' ? 'Kirim' : 'Chiqim',
          amount: num(t.amount),
          driver: driver ?? '',
          description: t.description ?? '',
          occurredAt: iso(t.occurredAt),
        })),
      }
    }
    case 'tickets': {
      const rows = await db.select({ t: supportTickets, driver: user.name, plate: trucks.plate }).from(supportTickets).leftJoin(user, eq(user.id, supportTickets.driverUserId)).leftJoin(trucks, eq(trucks.id, supportTickets.truckId)).orderBy(desc(supportTickets.createdAt))
      return {
        title: 'Yordam so‘rovlari',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Vaqt', key: 'createdAt', width: 20 },
          { header: 'Haydovchi', key: 'driver', width: 24 },
          { header: 'Mashina', key: 'plate', width: 14 },
          { header: 'Turi', key: 'kind', width: 16 },
          { header: 'Xabar', key: 'message', width: 50 },
          { header: 'Holat', key: 'status', width: 14 },
          { header: 'Javob', key: 'resolution', width: 40 },
          { header: 'Manba', key: 'source', width: 12 },
          { header: 'Hal qilingan', key: 'resolvedAt', width: 20 },
        ],
        rows: rows.map(({ t, driver, plate }) => ({
          ...t,
          driver: driver ?? '',
          plate: plate ?? '',
          resolution: t.resolution ?? '',
          createdAt: iso(t.createdAt),
          resolvedAt: iso(t.resolvedAt),
        })),
      }
    }
    case 'workshops': {
      const rows = await db.select().from(workshops).orderBy(desc(workshops.createdAt))
      return {
        title: 'Ustaxonalar',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Nomi', key: 'name', width: 28 },
          { header: 'Davlat', key: 'country', width: 16 },
          { header: 'Shahar', key: 'city', width: 16 },
          { header: 'Manzil', key: 'address', width: 32 },
          { header: 'Telefon', key: 'phone', width: 18 },
          { header: 'Xizmatlar', key: 'services', width: 36 },
          { header: 'Kenglik', key: 'lat', width: 12 },
          { header: 'Uzunlik', key: 'lng', width: 12 },
          { header: '24/7', key: 'open24h', width: 8 },
          { header: 'Reyting', key: 'rating', width: 10 },
        ],
        rows: rows.map((w) => ({ ...w, open24h: w.open24h ? 'Ha' : 'Yo‘q', rating: num(w.rating), country: w.country ?? '', city: w.city ?? '', address: w.address ?? '', phone: w.phone ?? '', services: w.services ?? '' })),
      }
    }
    default: {
      const rows = await db.select({ l: activityLog, actor: user.name }).from(activityLog).leftJoin(user, eq(user.id, activityLog.actorId)).orderBy(desc(activityLog.createdAt)).limit(20000)
      return {
        title: 'Faoliyat jurnali',
        columns: [
          { header: 'ID', key: 'id', width: 8 },
          { header: 'Vaqt', key: 'createdAt', width: 20 },
          { header: 'Kim', key: 'actor', width: 24 },
          { header: 'Harakat', key: 'action', width: 18 },
          { header: 'Obyekt', key: 'entity', width: 16 },
          { header: 'Obyekt ID', key: 'entityId', width: 14 },
        ],
        rows: rows.map(({ l, actor }) => ({ ...l, actor: actor ?? 'Tizim / mehmon', entityId: l.entityId ?? '', createdAt: iso(l.createdAt) })),
      }
    }
  }
}

export async function GET(req: Request) {
  const me = await getCurrentUser()
  if (!me || !can(me.role, 'export')) return new Response('Forbidden', { status: 403 })

  const entity = new URL(req.url).searchParams.get('entity') ?? ''
  let entities: string[]
  if (entity === 'all') {
    entities = Object.keys(ENTITY_PERMISSION).filter((e) => can(me.role, ENTITY_PERMISSION[e]))
  } else if (ENTITY_PERMISSION[entity] && can(me.role, ENTITY_PERMISSION[entity])) {
    entities = [entity]
  } else {
    return new Response('Forbidden', { status: 403 })
  }
  if (entities.length === 0) return new Response('Forbidden', { status: 403 })

  const wb = new ExcelJS.Workbook()
  wb.creator = 'WayGo Logistics'
  wb.created = new Date()
  for (const e of entities) {
    const sheet = await buildSheet(e)
    const ws = wb.addWorksheet(sheet.title)
    ws.columns = sheet.columns
    ws.addRows(sheet.rows)
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14233A' } }
    ws.views = [{ state: 'frozen', ySplit: 1 }]
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } }
  }

  const buffer = await wb.xlsx.writeBuffer()
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(buffer as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="waygo-${entity}-${stamp}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
