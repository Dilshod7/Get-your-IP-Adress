import { and, desc, eq, isNull, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { activityLog, applications, loads, supportTickets, trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { can, LOAD_STATUS_LABELS, TRUCK_STATUS_LABELS } from '@/lib/rbac'
import { dailyFinance, staffPerformance, totalsByCurrency } from '@/lib/stats'
import { rangeStart } from '@/lib/finance'
import { Chip, Empty, formatDate, formatMoney, PageHeader, Panel, Stat } from '@/components/admin/ui'
import { FinanceChart } from '@/components/admin/finance-chart'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireStaff('dashboard')
  const { denied } = await searchParams
  const showFinance = can(me.role, 'finance')

  const [truckRows, loadRows, [pending], [openTickets], recent] = await Promise.all([
    db.select({ status: trucks.status, n: sql<number>`count(*)::int` }).from(trucks).where(isNull(trucks.archivedAt)).groupBy(trucks.status),
    db.select({ status: loads.status, n: sql<number>`count(*)::int` }).from(loads).where(isNull(loads.archivedAt)).groupBy(loads.status),
    db.select({ n: sql<number>`count(*)::int` }).from(applications).where(eq(applications.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(supportTickets).where(ne(supportTickets.status, 'resolved')),
    db
      .select({ id: activityLog.id, action: activityLog.action, entity: activityLog.entity, entityId: activityLog.entityId, at: activityLog.createdAt, actor: user.name })
      .from(activityLog)
      .leftJoin(user, eq(user.id, activityLog.actorId))
      .orderBy(desc(activityLog.createdAt))
      .limit(8),
  ])

  const monthTotals = showFinance ? await totalsByCurrency(rangeStart('month')) : []
  const primary = monthTotals[0]?.currency ?? 'USD'
  const series = showFinance ? await dailyFinance(primary) : []
  const perf = can(me.role, 'staff') ? (await staffPerformance()).slice(0, 6) : []

  const truckTotal = truckRows.reduce((s, r) => s + r.n, 0)
  const loadCount = (s: string) => loadRows.find((r) => r.status === s)?.n ?? 0

  return (
    <>
      <PageHeader title={`Salom, ${me.name}`} description="Kompaniyaning bugungi holati: avtopark, yuklar, so‘rovlar va moliya." />
      {denied && (
        <p role="alert" className="mb-5 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Sizning rolingiz bu bo‘limga kira olmaydi.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Mashinalar" value={truckTotal} hint={`${truckRows.find((r) => r.status === 'moving')?.n ?? 0} tasi yo‘lda`} />
        <Stat label="Ochiq yuklar" value={loadCount('open')} hint={`${loadCount('in_transit')} ta yo‘lda`} />
        <Stat label="Yangi so‘rovlar (CRM)" value={pending?.n ?? 0} tone={(pending?.n ?? 0) > 0 ? 'warn' : undefined} />
        <Stat label="Ochiq yordam so‘rovlari" value={openTickets?.n ?? 0} tone={(openTickets?.n ?? 0) > 0 ? 'bad' : undefined} />
      </div>

      {showFinance && (
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Panel title={`Kirim va chiqim · oxirgi 30 kun (${primary})`} className="xl:col-span-2">
            <FinanceChart data={series} currency={primary} />
          </Panel>
          <Panel title="Shu oy">
            {monthTotals.length === 0 ? (
              <Empty>Hali moliyaviy yozuv yo‘q.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {monthTotals.map((t) => (
                  <li key={t.currency} className="py-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Kirim</span>
                      <span className="font-medium text-success">{formatMoney(t.income, t.currency)}</span>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <span className="text-muted-foreground">Chiqim</span>
                      <span className="font-medium">{formatMoney(t.expense, t.currency)}</span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-border pt-1">
                      <span className="text-muted-foreground">Sof</span>
                      <span className="font-semibold">{formatMoney(t.income - t.expense, t.currency)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Avtopark holati">
          {truckRows.length === 0 ? (
            <Empty>Hali mashina qo‘shilmagan.</Empty>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {truckRows.map((r) => (
                <li key={r.status} className="flex items-center justify-between">
                  <Chip tone={r.status === 'moving' ? 'good' : r.status === 'maintenance' ? 'warn' : r.status === 'offline' ? 'bad' : 'muted'}>
                    {TRUCK_STATUS_LABELS[r.status] ?? r.status}
                  </Chip>
                  <span className="font-semibold tabular-nums">{r.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Yuklar holati">
          {loadRows.length === 0 ? (
            <Empty>Hali yuk yo‘q.</Empty>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {loadRows.map((r) => (
                <li key={r.status} className="flex items-center justify-between">
                  <span>{LOAD_STATUS_LABELS[r.status] ?? r.status}</span>
                  <span className="font-semibold tabular-nums">{r.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="So‘nggi harakatlar">
          {recent.length === 0 ? (
            <Empty>Harakatlar hali yo‘q.</Empty>
          ) : (
            <ul className="space-y-3 text-sm">
              {recent.map((r) => (
                <li key={r.id}>
                  <p>
                    <span className="font-medium">{r.actor ?? 'Mehmon'}</span> · {r.action} · {r.entity}
                    {r.entityId ? ` #${r.entityId}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(r.at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {perf.length > 0 && (
        <Panel title="Xodimlar natijalari" className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-xs text-muted-foreground">
                  <th className="pb-2 text-start font-medium">Xodim</th>
                  <th className="pb-2 text-end font-medium">Biriktirilgan yuklar</th>
                  <th className="pb-2 text-end font-medium">Ko‘rilgan so‘rovlar</th>
                  <th className="pb-2 text-end font-medium">Hal qilingan yordam</th>
                  <th className="pb-2 text-end font-medium">Jami harakat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {perf.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-medium">{p.name}</td>
                    <td className="py-2.5 text-end tabular-nums">{p.loadsAssigned}</td>
                    <td className="py-2.5 text-end tabular-nums">{p.appsReviewed}</td>
                    <td className="py-2.5 text-end tabular-nums">{p.ticketsResolved}</td>
                    <td className="py-2.5 text-end font-semibold tabular-nums">{p.actions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  )
}
