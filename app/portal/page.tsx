import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { ArrowRight } from 'lucide-react'
import { db } from '@/lib/db'
import { loads, profiles, transactions, trucks } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { isStaffRole } from '@/lib/rbac'
import { getDictionary } from '@/lib/i18n/server'
import { driverEarnings, latestOpenLoads, nearbyLoads } from '@/lib/driver-data'
import { tg } from '@/lib/telegram'
import { requestLoad } from '@/app/portal/actions'
import { PortalShell } from '@/components/portal/shell'
import { HelpForm, PublishLoadForm, ShareLocation, TransactionForm } from '@/components/portal/forms'
import type { DictKey } from '@/lib/i18n/en'

export const metadata: Metadata = { title: 'Portal', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-border bg-card p-5 ${className ?? ''}`}>
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function money(n: number, c: string) {
  return `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${c}`
}

export default async function PortalPage() {
  const me = await getCurrentUser()
  if (!me) redirect('/login')
  if (isStaffRole(me.role)) redirect('/admin')
  const { dict: t } = await getDictionary()

  if (me.role === 'company') {
    const mine = await db
      .select()
      .from(loads)
      .where(and(eq(loads.companyUserId, me.id), isNull(loads.archivedAt)))
      .orderBy(desc(loads.createdAt))
      .limit(50)
    return (
      <PortalShell title={t['portal.company.title']} userName={me.name}>
        <div className="grid gap-6 lg:grid-cols-5">
          <Card title={t['portal.postLoad']} className="lg:col-span-3">
            <PublishLoadForm />
          </Card>
          <Card title={t['portal.myLoads']} className="lg:col-span-2">
            {mine.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t['portal.noData']}</p>
            ) : (
              <ul className="divide-y divide-border">
                {mine.map((l) => (
                  <li key={l.id} className="py-3 text-sm">
                    <p className="flex items-center gap-2 font-medium">
                      {l.origin} <ArrowRight className="size-3.5 text-primary rtl:rotate-180" aria-hidden="true" /> {l.destination}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.title} · {t[`status.${l.status}` as DictKey] ?? l.status}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </PortalShell>
    )
  }

  if (me.role !== 'driver') {
    return (
      <PortalShell title="WayGo" userName={me.name}>
        <p className="text-muted-foreground">{t['apply.success']}</p>
      </PortalShell>
    )
  }

  const [[truck], [profile], day, week, month, recent, botInfo] = await Promise.all([
    db.select().from(trucks).where(and(eq(trucks.driverUserId, me.id), isNull(trucks.archivedAt))).limit(1),
    db.select().from(profiles).where(eq(profiles.userId, me.id)).limit(1),
    driverEarnings(me.id, 'day'),
    driverEarnings(me.id, 'week'),
    driverEarnings(me.id, 'month'),
    db.select().from(transactions).where(eq(transactions.driverUserId, me.id)).orderBy(desc(transactions.occurredAt)).limit(8),
    tg<{ username: string }>('getMe', {}),
  ])

  const nearby =
    truck?.lat !== null && truck?.lat !== undefined && truck.lng !== null
      ? await nearbyLoads({ lat: truck.lat, lng: truck.lng }, 6)
      : await latestOpenLoads(6)

  const periods = [
    { label: t['portal.today'], rows: day },
    { label: t['portal.week'], rows: week },
    { label: t['portal.month'], rows: month },
  ]

  return (
    <PortalShell title={t['portal.driver.title']} userName={me.name}>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={t['portal.myTruck']}>
          {truck ? (
            <div className="space-y-4">
              <div>
                <p className="font-mono text-xl font-bold">{truck.plate}</p>
                <p className="text-sm text-muted-foreground">{[truck.model, truck.trailerType].filter(Boolean).join(' · ')}</p>
              </div>
              <ShareLocation hasTruck />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t['portal.noData']}</p>
          )}
        </Card>

        <Card title={t['portal.earnings']} className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            {periods.map((p) => (
              <div key={p.label} className="rounded-lg bg-muted p-4">
                <p className="text-xs font-medium text-muted-foreground">{p.label}</p>
                {p.rows.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">—</p>
                ) : (
                  p.rows.map((r) => (
                    <div key={r.currency} className="mt-2 text-sm">
                      <p className="font-heading text-lg font-semibold tabular-nums">{money(r.income - r.expense, r.currency)}</p>
                      <p className="text-xs text-muted-foreground">
                        +{money(r.income, r.currency)} / −{money(r.expense, r.currency)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title={t['portal.addExpense']}>
          <TransactionForm />
        </Card>

        <Card title={t['portal.nearbyLoads']} className="lg:col-span-2">
          {nearby.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t['board.empty']}</p>
          ) : (
            <ul className="divide-y divide-border">
              {nearby.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      {l.origin} <ArrowRight className="size-3.5 text-primary rtl:rotate-180" aria-hidden="true" /> {l.destination}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[l.cargoType, l.weightT ? `${l.weightT} t` : null, l.price ? `${l.price} ${l.currency}` : null, l.distanceKm !== null ? `${Math.round(l.distanceKm)} km` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <form action={requestLoad}>
                    <input type="hidden" name="loadId" value={l.id} />
                    <button type="submit" className="h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-accent">
                      {t['portal.take']}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t['portal.sos']}>
          <HelpForm />
        </Card>

        <Card title={t['portal.telegram']}>
          {profile?.telegramChatId ? (
            <p className="text-sm font-medium text-success">{t['portal.telegramLinked']}</p>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="text-muted-foreground">{t['portal.telegramHelp']}</p>
              {botInfo?.username && (
                <a href={`https://t.me/${botInfo.username}`} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                  @{botInfo.username}
                </a>
              )}
              <p className="rounded-lg bg-muted px-3 py-2 font-mono text-sm">/link {profile?.telegramLinkCode ?? '—'}</p>
            </div>
          )}
        </Card>

        <Card title={t['portal.earnings']} className="lg:col-span-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t['portal.noData']}</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {r.category}
                    {r.description ? <span className="text-muted-foreground"> · {r.description}</span> : null}
                  </span>
                  <span className={`font-medium tabular-nums ${r.kind === 'income' ? 'text-success' : ''}`}>
                    {r.kind === 'income' ? '+' : '−'}
                    {money(Number(r.amount), r.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PortalShell>
  )
}
