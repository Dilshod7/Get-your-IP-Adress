import { requireStaff } from '@/lib/session'
import { ROLE_LABELS, type Role } from '@/lib/rbac'
import { ChangePasswordForm } from '@/components/admin/change-password-form'
import { PageHeader, Panel } from '@/components/admin/ui'

export default async function AccountPage() {
  const me = await requireStaff()
  return (
    <>
      <PageHeader title="Mening akkauntim" description={`${me.name} · ${me.email} · ${ROLE_LABELS[me.role as Role] ?? me.role}`} />
      <Panel title="Parolni almashtirish">
        <ChangePasswordForm />
      </Panel>
    </>
  )
}
