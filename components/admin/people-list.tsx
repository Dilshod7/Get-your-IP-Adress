import { Archive, ArchiveRestore, Ban, CircleCheck } from 'lucide-react'
import { setPersonStatus, updatePerson, updateStaffRole } from '@/app/admin/actions/people'
import { Chip, Empty, formatDate, formatMoney, selectClass } from '@/components/admin/ui'
import { Collapsible, FormField, SubmitButton } from '@/components/admin/form-bits'
import { ResetPasswordForm } from '@/components/admin/person-forms'
import { DocsReview } from '@/components/admin/docs-review'
import { DOC_KINDS, type DocKind } from '@/lib/documents'
import type { DocSummary } from '@/lib/driver-docs'
import { ROLE_LABELS, STAFF_ROLES, canAssignRole, type Role } from '@/lib/rbac'
import type { PersonRow } from '@/lib/people'
import type { StaffPerformance } from '@/lib/stats'

type Props = {
  rows: PersonRow[]
  kind: 'staff' | 'driver' | 'company'
  actorId: string
  actorRole: string
  trucks?: Map<string, string>
  perf?: Map<string, StaffPerformance>
  archivedView?: boolean
  docs?: Map<string, Partial<Record<DocKind, DocSummary>>>
}

function StatusAction({ userId, status, label, icon: Icon, variant }: { userId: string; status: string; label: string; icon: typeof Archive; variant: 'outline' | 'danger' }) {
  return (
    <form action={setPersonStatus}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton variant={variant}>
        <Icon className="size-4" aria-hidden="true" />
        {label}
      </SubmitButton>
    </form>
  )
}

export function PeopleList({ rows, kind, actorId, actorRole, trucks, perf, archivedView, docs }: Props) {
  if (rows.length === 0) return <Empty>{archivedView ? 'Arxivda hech kim yo‘q.' : 'Hozircha hech kim yo‘q.'}</Empty>

  return (
    <ul className="space-y-3">
      {rows.map(({ u, p }) => {
        const isSelf = u.id === actorId
        const protectedRow = u.role === 'super_admin' && actorRole !== 'super_admin'
        const stats = perf?.get(u.id)
        return (
          <li key={u.id}>
            <Collapsible
              summary={
                <>
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold">{u.name}</span>
                    <span className="truncate text-xs font-normal text-muted-foreground">{u.email}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    {kind === 'staff' && <Chip tone="info">{ROLE_LABELS[u.role as Role] ?? u.role}</Chip>}
                    {kind === 'driver' && trucks?.get(u.id) && <Chip>{trucks.get(u.id)}</Chip>}
                    {kind === 'driver' && (
                      <Chip tone={DOC_KINDS.every((k) => docs?.get(u.id)?.[k]) ? 'good' : 'warn'}>
                        Hujjat {DOC_KINDS.filter((k) => docs?.get(u.id)?.[k]).length}/{DOC_KINDS.length}
                      </Chip>
                    )}
                    {kind === 'driver' && p?.telegramChatId && <Chip tone="good">Telegram</Chip>}
                    {kind === 'company' && p?.companyName && <Chip>{p.companyName}</Chip>}
                    <Chip tone={u.status === 'active' ? 'good' : u.status === 'disabled' ? 'warn' : 'muted'}>
                      {u.status === 'active' ? 'Faol' : u.status === 'disabled' ? 'To‘xtatilgan' : 'Arxivda'}
                    </Chip>
                  </span>
                </>
              }
            >
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Telefon</dt>
                      <dd>{p?.phone ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Joylashuv</dt>
                      <dd>{[p?.city, p?.country].filter(Boolean).join(', ') || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Ro‘yxatdan o‘tgan</dt>
                      <dd>{formatDate(u.createdAt)}</dd>
                    </div>
                    {kind === 'staff' && (
                      <div>
                        <dt className="text-xs text-muted-foreground">Maosh</dt>
                        <dd>{p?.salary ? formatMoney(p.salary) : '—'}</dd>
                      </div>
                    )}
                    {kind === 'driver' && (
                      <div>
                        <dt className="text-xs text-muted-foreground">Guvohnoma</dt>
                        <dd>{p?.licenseNo ?? '—'}</dd>
                      </div>
                    )}
                  </dl>

                  {kind === 'driver' && <DocsReview docs={docs?.get(u.id) ?? {}} />}

                  {stats && (
                    <dl className="grid grid-cols-4 gap-2 rounded-lg bg-muted p-3 text-center">
                      {[
                        ['Yuklar', stats.loadsAssigned],
                        ['So‘rovlar', stats.appsReviewed],
                        ['Yordam', stats.ticketsResolved],
                        ['Harakat', stats.actions],
                      ].map(([l, v]) => (
                        <div key={String(l)}>
                          <dd className="font-heading text-lg font-semibold tabular-nums">{v}</dd>
                          <dt className="text-xs text-muted-foreground">{l}</dt>
                        </div>
                      ))}
                    </dl>
                  )}

                  {!protectedRow && !isSelf && (
                    <div className="flex flex-wrap gap-2">
                      {u.status === 'active' && <StatusAction userId={u.id} status="disabled" label="To‘xtatish" icon={Ban} variant="outline" />}
                      {u.status === 'disabled' && <StatusAction userId={u.id} status="active" label="Faollashtirish" icon={CircleCheck} variant="outline" />}
                      {u.status !== 'archived' ? (
                        <StatusAction userId={u.id} status="archived" label="Arxivlash" icon={Archive} variant="danger" />
                      ) : (
                        <StatusAction userId={u.id} status="active" label="Arxivdan qaytarish" icon={ArchiveRestore} variant="outline" />
                      )}
                    </div>
                  )}

                  {!protectedRow && u.status !== 'archived' && <ResetPasswordForm userId={u.id} />}

                  {kind === 'staff' && !isSelf && !protectedRow && u.status !== 'archived' && (
                    <form action={updateStaffRole} className="flex items-end gap-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <FormField name="role" label="Rolni o‘zgartirish" className="flex-1">
                        <select name="role" defaultValue={u.role} className={selectClass}>
                          {STAFF_ROLES.filter((r) => canAssignRole(actorRole, r)).map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </FormField>
                      <SubmitButton variant="outline">Saqlash</SubmitButton>
                    </form>
                  )}
                </div>

                {!protectedRow && (
                  <form action={updatePerson} className="space-y-3">
                    <input type="hidden" name="userId" value={u.id} />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField name="name" label="Ism" defaultValue={u.name} required />
                      <FormField name="phone" label="Telefon" defaultValue={p?.phone} />
                      <FormField name="country" label="Davlat" defaultValue={p?.country} />
                      <FormField name="city" label="Shahar" defaultValue={p?.city} />
                      {kind === 'staff' && (
                        <>
                          <FormField name="position" label="Lavozim" defaultValue={p?.position} />
                          <FormField name="department" label="Bo‘lim" defaultValue={p?.department} />
                          <FormField name="salary" label="Maosh" type="number" step="0.01" min="0" defaultValue={p?.salary} />
                        </>
                      )}
                      {kind === 'driver' && <FormField name="licenseNo" label="Guvohnoma" defaultValue={p?.licenseNo} />}
                      {kind === 'company' && <FormField name="companyName" label="Kompaniya" defaultValue={p?.companyName} />}
                    </div>
                    <FormField name="notes" label="Izoh" defaultValue={p?.notes} />
                    <SubmitButton variant="outline">Ma’lumotlarni saqlash</SubmitButton>
                  </form>
                )}
              </div>
            </Collapsible>
          </li>
        )
      })}
    </ul>
  )
}
