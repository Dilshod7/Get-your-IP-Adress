'use client'

import { useActionState } from 'react'
import { ArrowRight, Check, Flag, Loader2, Truck, X } from 'lucide-react'
import { advanceLoad, respondToLoad } from '@/app/portal/actions'
import { useT } from '@/components/i18n-provider'
import type { ActionState } from '@/lib/action-utils'
import { CONTACT_PHONE_DISPLAY } from '@/lib/contact'
import type { DictKey } from '@/lib/i18n/en'
import { cn } from '@/lib/utils'

export type AssignedLoad = {
  id: number
  title: string
  status: string
  origin: string
  destination: string
  cargoType: string | null
  weightT: string | null
  price: string | null
  currency: string
  pickupDate: string | null
  contactPhone: string | null
}

function Btn({ pending, tone, children }: { pending: boolean; tone: 'primary' | 'outline'; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        'inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-60',
        tone === 'primary' ? 'bg-primary text-primary-foreground hover:opacity-90' : 'border border-border bg-card hover:bg-accent',
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

function LoadCard({ load, canAccept }: { load: AssignedLoad; canAccept: boolean }) {
  const t = useT()
  const [respState, respond, respPending] = useActionState<ActionState, FormData>(respondToLoad, {})
  const [advState, advance, advPending] = useActionState<ActionState, FormData>(advanceLoad, {})
  const error = respState.error ?? advState.error

  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            #{load.id} · {load.origin} <ArrowRight className="size-4 shrink-0 text-primary rtl:rotate-180" aria-hidden="true" /> {load.destination}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {[load.title, load.cargoType, load.weightT ? `${load.weightT} t` : null, load.pickupDate, load.price ? `${load.price} ${load.currency}` : null, CONTACT_PHONE_DISPLAY]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{t(`status.${load.status}` as DictKey)}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {load.status === 'assigned' && (
          <>
            <form action={respond}>
              <input type="hidden" name="loadId" value={load.id} />
              <input type="hidden" name="action" value="accept" />
              <Btn pending={respPending} tone="primary">
                <Check className="size-4" aria-hidden="true" />
                {t('portal.accept')}
              </Btn>
            </form>
            <form action={respond}>
              <input type="hidden" name="loadId" value={load.id} />
              <input type="hidden" name="action" value="decline" />
              <Btn pending={respPending} tone="outline">
                <X className="size-4" aria-hidden="true" />
                {t('portal.decline')}
              </Btn>
            </form>
            {!canAccept && <p className="text-xs text-muted-foreground">{t('portal.docs.required')}</p>}
          </>
        )}
        {(load.status === 'accepted' || load.status === 'in_transit') && (
          <form action={advance}>
            <input type="hidden" name="loadId" value={load.id} />
            <Btn pending={advPending} tone="primary">
              {load.status === 'accepted' ? <Truck className="size-4" aria-hidden="true" /> : <Flag className="size-4" aria-hidden="true" />}
              {load.status === 'accepted' ? t('portal.startTrip') : t('portal.markDelivered')}
            </Btn>
          </form>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {t(`portal.flow.${error}` as DictKey)}
        </p>
      )}
    </li>
  )
}

export function AssignedLoads({ loads, canAccept }: { loads: AssignedLoad[]; canAccept: boolean }) {
  const t = useT()
  if (loads.length === 0) return <p className="text-sm text-muted-foreground">{t('portal.assigned.none')}</p>
  return (
    <ul className="space-y-3">
      {loads.map((l) => (
        <LoadCard key={l.id} load={l} canAccept={canAccept} />
      ))}
    </ul>
  )
}
