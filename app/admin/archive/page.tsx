import { desc, eq, isNotNull } from 'drizzle-orm'
import { ArchiveRestore, Download } from 'lucide-react'
import { db } from '@/lib/db'
import { activityLog, loads, trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { can, STAFF_ROLES } from '@/lib/rbac'
import { listPeople } from '@/lib/people'
import { setLoadArchived } from '@/app/admin/actions/loads'
import { setTruckArchived } from '@/app/admin/actions/trucks'
import { PeopleList } from '@/components/admin/people-list'
import { SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, formatDate, PageHeader, Panel, Tabs } from '@/components/admin/ui'

const TABS = [
  { id: 'drivers', label: 'Haydovchilar' },
  { id: 'companies', label: 'Kompaniyalar' },
  { id: 'staff', label: 'Xodimlar' },
  { id: 'trucks', label: 'Mashinalar' },
  { id: 'loads', label: 'Yuklar' },
  { id: 'log', label: 'Faoliyat jurnali' },
]

export default async function ArchivePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await requireStaff('archive')
  const { tab: raw } = await searchParams
  const tab = TABS.find((t) => t.id === raw)?.id ?? 'drivers'

  let content: React.ReactNode = null

  if (tab === 'drivers' || tab === 'companies' || tab === 'staff') {
    const perm = tab === 'staff' ? 'staff' : tab
    const roles = tab === 'staff' ? [...STAFF_ROLES] : [tab === 'drivers' ? 'driver' : 'company']
    const rows = await listPeople(roles, true)
    content = can(me.role, perm as 'staff' | 'drivers' | 'companies') ? (
      <PeopleList rows={rows} kind={tab === 'drivers' ? 'driver' : tab === 'companies' ? 'company' : 'staff'} actorId={me.id} actorRole={me.role} archivedView />
    ) : (
      <Empty>Bu bo‘limni ko‘rish uchun ruxsat yo‘q.</Empty>
    )
  } else if (tab === 'trucks') {
    const rows = await db.select().from(trucks).where(isNotNull(trucks.archivedAt)).orderBy(desc(trucks.archivedAt))
    content =
      rows.length === 0 ? (
        <Empty>Arxivda mashina yo‘q.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((t) => (
            <li key={t.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm">
              <span>
                <span className="font-mono font-semibold">{t.plate}</span> · {t.model ?? '—'} · arxivlangan {formatDate(t.archivedAt)}
              </span>
              {can(me.role, 'trucks') && (
                <form action={setTruckArchived}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="archived" value="0" />
                  <SubmitButton variant="outline">
                    <ArchiveRestore className="size-4" aria-hidden="true" />
                    Qaytarish
                  </SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      )
  } else if (tab === 'loads') {
    const rows = await db.select().from(loads).where(isNotNull(loads.archivedAt)).orderBy(desc(loads.archivedAt)).limit(300)
    content =
      rows.length === 0 ? (
        <Empty>Arxivda yuk yo‘q.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
              <span className="min-w-0 truncate">
                #{l.id} · {l.origin} → {l.destination} · {l.title} <Chip>{l.status}</Chip>
              </span>
              {can(me.role, 'loads') && (
                <form action={setLoadArchived}>
                  <input type="hidden" name="loadId" value={l.id} />
                  <input type="hidden" name="archived" value="0" />
                  <SubmitButton variant="outline">
                    <ArchiveRestore className="size-4" aria-hidden="true" />
                    Qaytarish
                  </SubmitButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      )
  } else {
    const rows = await db
      .select({ l: activityLog, actor: user.name })
      .from(activityLog)
      .leftJoin(user, eq(user.id, activityLog.actorId))
      .orderBy(desc(activityLog.createdAt))
      .limit(300)
    content = (
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="pb-2 text-start font-medium">Vaqt</th>
                <th className="pb-2 text-start font-medium">Kim</th>
                <th className="pb-2 text-start font-medium">Harakat</th>
                <th className="pb-2 text-start font-medium">Obyekt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ l, actor }) => (
                <tr key={l.id}>
                  <td className="py-2 whitespace-nowrap text-muted-foreground">{formatDate(l.createdAt)}</td>
                  <td className="py-2">{actor ?? 'Tizim / mehmon'}</td>
                  <td className="py-2">{l.action}</td>
                  <td className="py-2">
                    {l.entity}
                    {l.entityId ? ` #${l.entityId}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    )
  }

  return (
    <>
      <PageHeader
        title="Arxiv"
        description="Arxivlangan haydovchilar, kompaniyalar, xodimlar, mashinalar va yuklar hamda barcha harakatlar jurnali. Hech narsa o‘chirib yuborilmaydi."
        exportEntity={tab === 'log' ? 'activity' : undefined}
      >
        {can(me.role, 'export') && (
          <a href="/api/admin/export?entity=all" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90">
            <Download className="size-4" aria-hidden="true" />
            Hammasini Excelga yuklash
          </a>
        )}
      </PageHeader>
      <Tabs active={tab} items={TABS.map((t) => ({ ...t, href: `/admin/archive?tab=${t.id}` }))} />
      {content}
    </>
  )
}
