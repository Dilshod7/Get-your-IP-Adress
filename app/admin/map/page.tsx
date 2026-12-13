import { requireStaff } from '@/lib/session'
import { LiveMapLoader } from '@/components/admin/live-map-loader'
import { PageHeader } from '@/components/admin/ui'

export default async function MapPage() {
  await requireStaff('map')
  return (
    <>
      <PageHeader
        title="Jonli xarita"
        description="Sun’iy yo‘ldosh tasviri ustida har bir mashinaning joylashuvi, holati va yo‘nalishi. Ustaxonalar xaritani yaqinlashtirganda paydo bo‘ladi."
      />
      <LiveMapLoader />
    </>
  )
}
