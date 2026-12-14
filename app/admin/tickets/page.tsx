import { desc, eq, ne } from 'drizzle-orm'
import { MapPin } from 'lucide-react'
import { db } from '@/lib/db'
import { supportTickets, trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { updateTicket } from '@/app/admin/actions/support'
import { SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, formatDate, PageHeader, Panel, selectClass, Tabs } from '@/components/admin/ui'

const KIND: Record<string, string> = { help: 'Yordam', breakdown: 'Texnik nosozlik', accident: 'Avariya', load_request: 'Yuk so‘rovi', load_declined: 'Yuk rad etildi', documents: 'Hujjatlar' }
const STATUS: Record<string, string> = { open: 'Ochiq', in_progress: 'Ko‘rilmoqda', resolved: 'Hal qilindi' }

export default async function TicketsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff('tickets')
  const { status: raw } = await searchParams
  const status = raw === 'resolved' || raw === 'all' ? raw : 'active'

  const rows = await db
    .select({ t: supportTickets, driver: user.name, plate: trucks.plate })
    .from(supportTickets)
    .leftJoin(user, eq(user.id, supportTickets.driverUserId))
    .leftJoin(trucks, eq(trucks.id, supportTickets.truckId))
    .where(status === 'active' ? ne(supportTickets.status, 'resolved') : status === 'resolved' ? eq(supportTickets.status, 'resolved') : undefined)
    .orderBy(desc(supportTickets.createdAt))
    .limit(200)

  return (
    <>
      <PageHeader
        title="Yordam so‘rovlari"
        description="Haydovchilar Telegram bot yoki kabinet orqali yuborgan texnik nosozlik va yordam so‘rovlari shu yerga real vaqtda tushadi."
        exportEntity="tickets"
      />
      <Tabs
        active={status}
        items={[
          { id: 'active', label: 'Faol', href: '/admin/tickets' },
          { id: 'resolved', label: 'Hal qilingan', href: '/admin/tickets?status=resolved' },
          { id: 'all', label: 'Hammasi', href: '/admin/tickets?status=all' },
        ]}
      />
      {rows.length === 0 ? (
        <Empty>So‘rovlar yo‘q.</Empty>
      ) : (
        <div className="space-y-4">
          {rows.map(({ t, driver, plate }) => (
            <Panel key={t.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    #{t.id} · {driver ?? 'Noma’lum haydovchi'}
                    {plate ? ` · ${plate}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(t.createdAt)} · {t.source === 'telegram' ? 'Telegram bot' : 'Kabinet'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Chip tone="info">{KIND[t.kind] ?? t.kind}</Chip>
                  <Chip tone={t.status === 'resolved' ? 'good' : t.status === 'in_progress' ? 'warn' : 'bad'}>{STATUS[t.status] ?? t.status}</Chip>
                </div>
              </div>
              <p className="mt-3 rounded-lg bg-muted p-3 text-sm">{t.message}</p>
              {t.lat !== null && t.lng !== null && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${t.lat}&mlon=${t.lng}#map=13/${t.lat}/${t.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                >
                  <MapPin className="size-4" aria-hidden="true" />
                  {t.lat.toFixed(4)}, {t.lng.toFixed(4)}
                </a>
              )}
              <form action={updateTicket} className="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-4">
                <input type="hidden" name="id" value={t.id} />
                <select name="status" aria-label="Holat" defaultValue={t.status} className={`${selectClass} w-40`}>
                  {Object.entries(STATUS).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                <input
                  name="resolution"
                  defaultValue={t.resolution ?? ''}
                  placeholder="Haydovchiga javob (Telegramga yuboriladi)"
                  aria-label="Javob"
                  className="h-9 min-w-64 flex-1 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <SubmitButton>Yangilash</SubmitButton>
              </form>
            </Panel>
          ))}
        </div>
      )}
    </>
  )
}
