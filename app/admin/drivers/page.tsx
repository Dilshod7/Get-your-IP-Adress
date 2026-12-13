import { requireStaff } from '@/lib/session'
import { driverTruckMap, listPeople } from '@/lib/people'
import { CreatePersonForm } from '@/components/admin/person-forms'
import { PeopleList } from '@/components/admin/people-list'
import { Collapsible } from '@/components/admin/form-bits'
import { PageHeader } from '@/components/admin/ui'

export default async function DriversPage() {
  const me = await requireStaff('drivers')
  const [rows, trucks] = await Promise.all([listPeople(['driver'], false), driverTruckMap()])
  return (
    <>
      <PageHeader title="Haydovchilar" description="Tasdiqlangan haydovchilar, ularning mashinalari va Telegram bot ulanishi." exportEntity="drivers" />
      <div className="mb-6">
        <Collapsible summary="Yangi haydovchi akkaunti yaratish">
          <CreatePersonForm kind="driver" />
        </Collapsible>
      </div>
      <PeopleList rows={rows} kind="driver" actorId={me.id} actorRole={me.role} trucks={trucks} />
    </>
  )
}
