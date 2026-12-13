import Link from 'next/link'
import { eq, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { CameraFeed } from '@/components/admin/camera-feed'
import { Empty, PageHeader, Tabs } from '@/components/admin/ui'

export default async function CamerasPage({ searchParams }: { searchParams: Promise<{ truck?: string }> }) {
  await requireStaff('cameras')
  const { truck } = await searchParams
  const rows = await db
    .select({ t: trucks, driver: user.name })
    .from(trucks)
    .leftJoin(user, eq(user.id, trucks.driverUserId))
    .where(isNull(trucks.archivedAt))
  const withCams = rows.filter((r) => r.t.cameras.length > 0)
  const active = withCams.find((r) => String(r.t.id) === truck) ?? withCams[0]

  return (
    <>
      <PageHeader
        title="Kameralar"
        description="Mashinalarga ulangan kameralarni real vaqtda ko‘ring. HLS (.m3u8), MJPEG, JPG snapshot va MP4/WebM oqimlari qo‘llab-quvvatlanadi."
      />
      {withCams.length === 0 ? (
        <Empty>
          Hali hech bir mashinaga kamera ulanmagan. <Link href="/admin/trucks" className="text-primary underline">Mashinalar</Link> bo‘limida kamera oqim manzilini qo‘shing.
        </Empty>
      ) : (
        <>
          <Tabs
            active={String(active.t.id)}
            items={withCams.map((r) => ({ id: String(r.t.id), label: r.t.plate, href: `/admin/cameras?truck=${r.t.id}` }))}
          />
          <p className="mb-4 text-sm text-muted-foreground">
            {active.t.plate} · {active.driver ?? 'Haydovchisiz'} · {active.t.cameras.length} ta kamera
          </p>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {active.t.cameras.map((c) => (
              <CameraFeed key={`${active.t.id}-${c.url}`} name={c.name} url={c.url} />
            ))}
          </div>
        </>
      )}
    </>
  )
}
