import Link from 'next/link'
import { desc } from 'drizzle-orm'
import { Trash2 } from 'lucide-react'
import { db } from '@/lib/db'
import { workshops } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { deleteWorkshop } from '@/app/admin/actions/support'
import { WorkshopForm } from '@/components/admin/workshop-form'
import { Collapsible, SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, PageHeader } from '@/components/admin/ui'

export default async function WorkshopsPage() {
  await requireStaff('workshops')
  const rows = await db.select().from(workshops).orderBy(desc(workshops.createdAt))
  return (
    <>
      <PageHeader
        title="Ustaxonalar"
        description="Hamkor ustaxonalaringizni shu yerda qo‘shing. Jonli xaritada esa butun dunyo bo‘ylab yuk mashinalari ustaxonalari (OpenStreetMap ma’lumotlari) ham avtomatik ko‘rinadi."
        exportEntity="workshops"
      >
        <Link href="/admin/map" className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-accent">
          Xaritada ko‘rish
        </Link>
      </PageHeader>
      <div className="mb-6">
        <Collapsible summary="Hamkor ustaxona qo‘shish">
          <WorkshopForm />
        </Collapsible>
      </div>
      {rows.length === 0 ? (
        <Empty>Hamkor ustaxonalar hali qo‘shilmagan. Xaritada barcha ommaviy ustaxonalar ko‘rinadi.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((w) => (
            <li key={w.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{w.name}</h2>
                  <p className="text-sm text-muted-foreground">{[w.address, w.city, w.country].filter(Boolean).join(', ') || '—'}</p>
                </div>
                <form action={deleteWorkshop}>
                  <input type="hidden" name="id" value={w.id} />
                  <SubmitButton variant="ghost" className="h-8 px-2">
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span className="sr-only">O‘chirish</span>
                  </SubmitButton>
                </form>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {w.open24h && <Chip tone="good">24/7</Chip>}
                {w.rating && <Chip tone="info">Reyting {w.rating}</Chip>}
                {w.phone && <Chip>{w.phone}</Chip>}
              </div>
              {w.services && <p className="mt-3 text-sm">{w.services}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
