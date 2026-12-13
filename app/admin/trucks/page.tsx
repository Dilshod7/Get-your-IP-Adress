import { desc, eq, isNull } from 'drizzle-orm'
import { Archive, RefreshCw } from 'lucide-react'
import { db } from '@/lib/db'
import { trucks, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { camerasToText } from '@/lib/fleet'
import { TRUCK_STATUSES, TRUCK_STATUS_LABELS } from '@/lib/rbac'
import { rotateTrackerToken, setTruckArchived, updateTruck } from '@/app/admin/actions/trucks'
import { CreateTruckForm } from '@/components/admin/truck-form'
import { Collapsible, FormField, SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, formatDate, PageHeader, selectClass } from '@/components/admin/ui'

export default async function TrucksPage() {
  await requireStaff('trucks')
  const [rows, drivers] = await Promise.all([
    db
      .select({ t: trucks, driver: user.name })
      .from(trucks)
      .leftJoin(user, eq(user.id, trucks.driverUserId))
      .where(isNull(trucks.archivedAt))
      .orderBy(desc(trucks.createdAt)),
    db.select({ id: user.id, name: user.name }).from(user).where(eq(user.role, 'driver')),
  ])

  return (
    <>
      <PageHeader
        title="Yuk mashinalari"
        description="Avtopark, haydovchi biriktirish, kameralar va GPS qurilma ulanishi."
        exportEntity="trucks"
      />
      <div className="mb-6">
        <Collapsible summary="Yangi mashina qo‘shish">
          <CreateTruckForm drivers={drivers} />
        </Collapsible>
      </div>

      {rows.length === 0 ? (
        <Empty>Hali mashina qo‘shilmagan.</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ t, driver }) => (
            <li key={t.id}>
              <Collapsible
                summary={
                  <>
                    <span className="flex flex-1 flex-wrap items-center gap-x-3">
                      <span className="font-mono font-semibold">{t.plate}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {[t.model, t.trailerType].filter(Boolean).join(' · ') || '—'}
                        {driver ? ` · ${driver}` : ''}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {t.cameras.length > 0 && <Chip>{t.cameras.length} kamera</Chip>}
                      <Chip tone={t.status === 'moving' ? 'good' : t.status === 'maintenance' ? 'warn' : t.status === 'offline' ? 'bad' : 'muted'}>
                        {TRUCK_STATUS_LABELS[t.status] ?? t.status}
                      </Chip>
                    </span>
                  </>
                }
              >
                <div className="grid gap-6 lg:grid-cols-2">
                  <form action={updateTruck} className="space-y-3">
                    <input type="hidden" name="id" value={t.id} />
                    <div className="grid grid-cols-2 gap-3">
                      <FormField name="model" label="Model" defaultValue={t.model} />
                      <FormField name="trailerType" label="Tirkama" defaultValue={t.trailerType} />
                      <FormField name="capacityT" label="Sig‘im (t)" type="number" step="0.1" min="0" defaultValue={t.capacityT} />
                      <FormField name="status" label="Holat">
                        <select name="status" defaultValue={t.status} className={selectClass}>
                          {TRUCK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {TRUCK_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </FormField>
                      <FormField name="driverUserId" label="Haydovchi" className="col-span-2">
                        <select name="driverUserId" defaultValue={t.driverUserId ?? ''} className={selectClass}>
                          <option value="">Biriktirilmagan</option>
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </FormField>
                    </div>
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-medium leading-none">Kameralar (Nom | URL)</span>
                      <textarea
                        name="cameras"
                        rows={3}
                        defaultValue={camerasToText(t.cameras)}
                        className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                    </label>
                    <SubmitButton variant="outline">Saqlash</SubmitButton>
                  </form>

                  <div className="space-y-4 text-sm">
                    <dl className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="text-xs text-muted-foreground">Oxirgi joylashuv</dt>
                        <dd>{t.lat !== null && t.lng !== null ? `${t.lat.toFixed(4)}, ${t.lng.toFixed(4)}` : 'Yo‘q'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Yangilangan</dt>
                        <dd>{formatDate(t.positionAt)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Tezlik</dt>
                        <dd>{t.speedKmh !== null ? `${Math.round(t.speedKmh)} km/soat` : '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Manzil</dt>
                        <dd>{t.destName ?? '—'}</dd>
                      </div>
                    </dl>

                    <div className="rounded-lg bg-muted p-3">
                      <p className="text-xs font-semibold">GPS qurilma ulash</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Trekerdan quyidagi manzilga POST yuboring: <code>/api/tracker</code> (Authorization: Bearer token, JSON: lat, lng, speed, heading, fuel).
                      </p>
                      <p className="mt-2 break-all rounded bg-card px-2 py-1.5 font-mono text-xs">{t.trackerToken ?? '—'}</p>
                      <div className="mt-2 flex gap-2">
                        <form action={rotateTrackerToken}>
                          <input type="hidden" name="id" value={t.id} />
                          <SubmitButton variant="outline">
                            <RefreshCw className="size-4" aria-hidden="true" />
                            Tokenni yangilash
                          </SubmitButton>
                        </form>
                        <form action={setTruckArchived}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="archived" value="1" />
                          <SubmitButton variant="danger">
                            <Archive className="size-4" aria-hidden="true" />
                            Arxivlash
                          </SubmitButton>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              </Collapsible>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
