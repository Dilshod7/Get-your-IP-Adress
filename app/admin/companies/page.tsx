import { requireStaff } from '@/lib/session'
import { listPeople } from '@/lib/people'
import { CreatePersonForm } from '@/components/admin/person-forms'
import { PeopleList } from '@/components/admin/people-list'
import { Collapsible } from '@/components/admin/form-bits'
import { PageHeader } from '@/components/admin/ui'

export default async function CompaniesPage() {
  const me = await requireStaff('companies')
  const rows = await listPeople(['company'], false)
  return (
    <>
      <PageHeader title="Kompaniyalar" description="Yuk e’lon qiladigan kompaniyalar va yuk egalari akkauntlari." exportEntity="companies" />
      <div className="mb-6">
        <Collapsible summary="Yangi kompaniya akkaunti yaratish">
          <CreatePersonForm kind="company" />
        </Collapsible>
      </div>
      <PeopleList rows={rows} kind="company" actorId={me.id} actorRole={me.role} />
    </>
  )
}
