import { desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { applications, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { ApplicationActions } from '@/components/admin/application-actions'
import { Chip, Empty, formatDate, PageHeader, Panel, Tabs } from '@/components/admin/ui'

const TYPE_LABEL: Record<string, string> = { driver: 'Haydovchi', carrier: 'Tashuvchi kompaniya', shipper: 'Yuk egasi' }
const DETAIL_LABEL: Record<string, string> = {
  truckPlate: 'Mashina raqami',
  truckModel: 'Mashina modeli',
  license: 'Guvohnoma',
  experience: 'Tajriba',
  fleetSize: 'Avtopark',
  cargoTypes: 'Yuk turi',
}

export default async function CrmPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff('crm')
  const { status: raw } = await searchParams
  const status = raw === 'approved' || raw === 'rejected' || raw === 'all' ? raw : 'pending'

  const counts = await db.select({ status: applications.status, n: sql<number>`count(*)::int` }).from(applications).groupBy(applications.status)
  const count = (s: string) => counts.find((c) => c.status === s)?.n ?? 0

  const rows = await db
    .select({ app: applications, reviewer: user.name })
    .from(applications)
    .leftJoin(user, eq(user.id, applications.reviewedBy))
    .where(status === 'all' ? undefined : eq(applications.status, status))
    .orderBy(desc(applications.createdAt))
    .limit(200)

  return (
    <>
      <PageHeader
        title="CRM · ro‘yxatdan o‘tish so‘rovlari"
        description="Saytdan kelgan haydovchi, tashuvchi va yuk egalari so‘rovlari. Tasdiqlaganingizda akkaunt yaratiladi va login-parol beriladi."
        exportEntity="applications"
      />
      <Tabs
        active={status}
        items={[
          { id: 'pending', label: `Kutilmoqda (${count('pending')})`, href: '/admin/crm?status=pending' },
          { id: 'approved', label: `Tasdiqlangan (${count('approved')})`, href: '/admin/crm?status=approved' },
          { id: 'rejected', label: `Rad etilgan (${count('rejected')})`, href: '/admin/crm?status=rejected' },
          { id: 'all', label: 'Hammasi', href: '/admin/crm?status=all' },
        ]}
      />

      {rows.length === 0 ? (
        <Empty>Bu bo‘limda so‘rov yo‘q.</Empty>
      ) : (
        <div className="space-y-4">
          {rows.map(({ app, reviewer }) => (
            <Panel key={app.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{app.fullName}</h2>
                  <p className="text-sm text-muted-foreground">
                    {app.companyName ? `${app.companyName} · ` : ''}
                    {[app.city, app.country].filter(Boolean).join(', ') || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Chip tone="info">{TYPE_LABEL[app.type] ?? app.type}</Chip>
                  <Chip tone={app.status === 'approved' ? 'good' : app.status === 'rejected' ? 'bad' : 'warn'}>
                    {app.status === 'approved' ? 'Tasdiqlangan' : app.status === 'rejected' ? 'Rad etilgan' : 'Kutilmoqda'}
                  </Chip>
                </div>
              </div>
              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Email</dt>
                  <dd>{app.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Telefon</dt>
                  <dd>{app.phone}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Yuborilgan</dt>
                  <dd>{formatDate(app.createdAt)}</dd>
                </div>
                {Object.entries(app.details).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted-foreground">{DETAIL_LABEL[k] ?? k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {app.message && <p className="mt-3 rounded-lg bg-muted p-3 text-sm">{app.message}</p>}
              <div className="mt-4">
                {app.status === 'pending' ? (
                  <ApplicationActions id={app.id} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {reviewer ? `${reviewer} tomonidan` : ''} {formatDate(app.reviewedAt)}
                    {app.reviewNote ? ` · Sabab: ${app.reviewNote}` : ''}
                  </p>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}
    </>
  )
}
