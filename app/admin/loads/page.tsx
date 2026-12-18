import { and, desc, eq, isNull } from 'drizzle-orm'
import { Archive, ArrowRight } from 'lucide-react'
import { db } from '@/lib/db'
import { loads, trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { LOAD_STATUSES, LOAD_STATUS_LABELS } from '@/lib/rbac'
import { assignLoad, createLoadAction, setLoadArchived, setLoadStatus } from '@/app/admin/actions/loads'
import { LoadForm } from '@/components/admin/load-form'
import { Collapsible, SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, formatDate, formatMoney, PageHeader, selectClass, Tabs } from '@/components/admin/ui'

const TONE: Record<string, 'good' | 'warn' | 'info' | 'bad' | 'muted'> = {
  open: 'warn',
  assigned: 'info',
  accepted: 'info',
  in_transit: 'info',
  delivered: 'good',
  cancelled: 'bad',
}

export default async function LoadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff('loads')
  const { status: raw } = await searchParams
  const status = (LOAD_STATUSES as readonly string[]).includes(raw ?? '') ? (raw as string) : 'all'

  const [rows, truckRows] = await Promise.all([
    db
      .select({ l: loads, driver: user.name, plate: trucks.plate })
      .from(loads)
      .leftJoin(user, eq(user.id, loads.driverUserId))
      .leftJoin(trucks, eq(trucks.id, loads.truckId))
      .where(and(isNull(loads.archivedAt), status === 'all' ? undefined : eq(loads.status, status)))
      .orderBy(desc(loads.createdAt))
      .limit(200),
    db.select({ id: trucks.id, plate: trucks.plate, driver: user.name }).from(trucks).leftJoin(user, eq(user.id, trucks.driverUserId)).where(isNull(trucks.archivedAt)),
  ])

  return (
    <>
      <PageHeader
        title="Yuklar"
        description="Yangi yuk e’lon qilganingizda u saytda va Telegram kanalda real vaqtda paydo bo‘ladi."
        exportEntity="loads"
      />
      <div className="mb-6">
        <Collapsible summary="Yangi yuk e’lon qilish" className="open:shadow-sm">
          <LoadForm action={createLoadAction} />
        </Collapsible>
      </div>

      <Tabs
        active={status}
        items={[
          { id: 'all', label: 'Hammasi', href: '/admin/loads' },
          ...LOAD_STATUSES.map((s) => ({ id: s, label: LOAD_STATUS_LABELS[s], href: `/admin/loads?status=${s}` })),
        ]}
      />

      {rows.length === 0 ? (
        <Empty>Yuklar topilmadi.</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ l, driver, plate }) => (
            <li key={l.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span>#{l.id}</span>
                    <span>{l.origin}</span>
                    <ArrowRight className="size-4 text-primary" aria-hidden="true" />
                    <span>{l.destination}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {l.title}
                    {l.cargoType ? ` · ${l.cargoType}` : ''}
                    {l.weightT ? ` · ${l.weightT} t` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {l.price && <span className="text-sm font-semibold">{formatMoney(l.price, l.currency)}</span>}
                  <Chip tone={TONE[l.status] ?? 'muted'}>{LOAD_STATUS_LABELS[l.status] ?? l.status}</Chip>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {formatDate(l.createdAt)}
                {l.pickupDate ? ` · yuklash: ${l.pickupDate}` : ''}
                {plate ? ` · mashina: ${plate}` : ''}
                {driver ? ` · haydovchi: ${driver}` : ''}
                {l.telegramMessageId ? ' · Telegramda e’lon qilingan' : ''}
              </p>

              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-4">
                <form action={assignLoad} className="flex items-center gap-2">
                  <input type="hidden" name="loadId" value={l.id} />
                  <select name="truckId" aria-label="Mashinani tanlang" required className={`${selectClass} w-52`} defaultValue={l.truckId ?? ''}>
                    <option value="" disabled>
                      Mashina biriktirish…
                    </option>
                    {truckRows.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.plate}
                        {t.driver ? ` · ${t.driver}` : ''}
                      </option>
                    ))}
                  </select>
                  <SubmitButton variant="outline">Biriktirish</SubmitButton>
                </form>
                <form action={setLoadStatus} className="flex items-center gap-2">
                  <input type="hidden" name="loadId" value={l.id} />
                  <select name="status" aria-label="Holat" defaultValue={l.status} className={`${selectClass} w-40`}>
                    {LOAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {LOAD_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <SubmitButton variant="outline">Holat</SubmitButton>
                </form>
                <form action={setLoadArchived}>
                  <input type="hidden" name="loadId" value={l.id} />
                  <input type="hidden" name="archived" value="1" />
                  <SubmitButton variant="ghost">
                    <Archive className="size-4" aria-hidden="true" />
                    Arxivlash
                  </SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
