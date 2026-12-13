import { requireStaff } from '@/lib/session'
import { listPeople } from '@/lib/people'
import { staffPerformance } from '@/lib/stats'
import { canAssignRole, PERMISSIONS, PERMISSION_LABELS, ROLE_LABELS, ROLE_PERMISSIONS, STAFF_ROLES } from '@/lib/rbac'
import { Collapsible } from '@/components/admin/form-bits'
import { CreatePersonForm } from '@/components/admin/person-forms'
import { PeopleList } from '@/components/admin/people-list'
import { PageHeader, Panel } from '@/components/admin/ui'

export default async function StaffPage() {
  const me = await requireStaff('staff')
  const [rows, perf] = await Promise.all([listPeople([...STAFF_ROLES], false), staffPerformance()])
  const roles = STAFF_ROLES.filter((r) => canAssignRole(me.role, r)).map((r) => ({ value: r, label: ROLE_LABELS[r] }))
  const canCreate = me.role === 'super_admin' || me.role === 'manager'

  return (
    <>
      <PageHeader
        title="Xodimlar"
        description="Menejer, dispetcher, buxgalter va boshqa rollarga login-parol bering. Har bir rol faqat o‘ziga ruxsat berilgan bo‘limlarni ko‘radi."
        exportEntity="staff"
      />

      {canCreate && (
        <Panel title="Yangi xodim akkaunti" className="mb-6">
          <CreatePersonForm kind="staff" roles={roles} />
        </Panel>
      )}

      <PeopleList
        rows={rows}
        kind="staff"
        actorId={me.id}
        actorRole={me.role}
        perf={new Map(perf.map((p) => [p.id, p]))}
      />

      <div className="mt-6">
        <Collapsible summary="Rollar va ruxsatlar jadvali">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="pb-2 text-start font-medium">Bo‘lim</th>
                  {STAFF_ROLES.map((r) => (
                    <th key={r} className="px-2 pb-2 text-center font-medium">
                      {ROLE_LABELS[r]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PERMISSIONS.map((perm) => (
                  <tr key={perm}>
                    <td className="py-2">{PERMISSION_LABELS[perm]}</td>
                    {STAFF_ROLES.map((r) => (
                      <td key={r} className="px-2 py-2 text-center">
                        {ROLE_PERMISSIONS[r].includes(perm) ? (
                          <span className="text-success" aria-label="Ruxsat bor">
                            ●
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40" aria-label="Ruxsat yo‘q">
                            —
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Collapsible>
      </div>
    </>
  )
}
