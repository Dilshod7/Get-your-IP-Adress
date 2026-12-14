'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Check, Loader2, LifeBuoy, Send } from 'lucide-react'
import { addDriverTransaction, publishCompanyLoad, sendHelpRequest } from '@/app/portal/actions'
import { useT } from '@/components/i18n-provider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CURRENCIES } from '@/lib/currencies'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/finance'
import type { ActionState } from '@/lib/action-utils'
import { cn } from '@/lib/utils'

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

function Field({ name, label, type = 'text', required, step }: { name: string; label: string; type?: string; required?: boolean; step?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`pf-${name}`}>{label}</Label>
      <Input id={`pf-${name}`} name={name} type={type} required={required} step={step} className="h-10" />
    </div>
  )
}

function Submit({ pending, children, className }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60', className)}
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function TransactionForm() {
  const t = useT()
  const [state, action, pending] = useActionState<ActionState, FormData>(addDriverTransaction, {})
  const [kind, setKind] = useState<'income' | 'expense'>('expense')
  const cats = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup">
        {(['expense', 'income'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => setKind(k)}
            className={cn('rounded-md py-2 text-sm font-medium', kind === k ? 'bg-card shadow-sm' : 'text-muted-foreground')}
          >
            {k === 'income' ? t('portal.income') : t('portal.expense')}
          </button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid grid-cols-2 gap-3">
        <Field name="amount" label={t('portal.amount')} type="number" step="0.01" required />
        <div className="space-y-1.5">
          <Label htmlFor="pf-currency">{t('portal.currency')}</Label>
          <select id="pf-currency" name="currency" defaultValue="USD" className={selectClass}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pf-category">{t('portal.category')}</Label>
        <select id="pf-category" name="category" key={kind} className={selectClass}>
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <Field name="description" label={t('portal.notes')} />
      <div className="flex items-center gap-3">
        <Submit pending={pending}>{t('portal.save')}</Submit>
        {state.ok && (
          <span role="status" className="flex items-center gap-1 text-sm text-success">
            <Check className="size-4" aria-hidden="true" />
            OK
          </span>
        )}
        {state.error && <span role="alert" className="text-sm text-destructive">!</span>}
      </div>
    </form>
  )
}

export function HelpForm() {
  const t = useT()
  const [state, action, pending] = useActionState<ActionState, FormData>(sendHelpRequest, {})
  return (
    <form action={action} className="space-y-3">
      <Textarea name="message" required minLength={3} rows={3} placeholder={t('portal.sosPlaceholder')} aria-label={t('portal.sos')} />
      <div className="flex items-center gap-3">
        <Submit pending={pending}>
          <LifeBuoy className="size-4" aria-hidden="true" />
          {t('portal.send')}
        </Submit>
        {state.ok && (
          <span role="status" className="text-sm text-success">
            {t('portal.sent')}
          </span>
        )}
      </div>
    </form>
  )
}

export function PublishLoadForm() {
  const t = useT()
  const [state, action, pending] = useActionState<ActionState, FormData>(publishCompanyLoad, {})
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state])
  return (
    <form ref={formRef} action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="title" label={t('portal.loadTitle')} required />
        <Field name="cargoType" label={t('portal.cargoType')} />
        <Field name="origin" label={t('portal.origin')} required />
        <Field name="destination" label={t('portal.destination')} required />
        <Field name="weightT" label={t('portal.weight')} type="number" step="0.1" />
        <Field name="pickupDate" label={t('portal.pickupDate')} type="date" />
        <Field name="price" label={t('portal.price')} type="number" step="0.01" />
        <div className="space-y-1.5">
          <Label htmlFor="pf-currency2">{t('portal.currency')}</Label>
          <select id="pf-currency2" name="currency" defaultValue="USD" className={selectClass}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <Field name="contactPhone" label={t('apply.phone')} type="tel" />
        <Field name="notes" label={t('portal.notes')} />
      </div>
      <div className="flex items-center gap-3">
        <Submit pending={pending}>
          <Send className="size-4" aria-hidden="true" />
          {t('portal.publish')}
        </Submit>
        {state.ok && (
          <span role="status" className="text-sm text-success">
            {t('portal.published')}
          </span>
        )}
        {state.error && (
          <span role="alert" className="text-sm text-destructive">
            {t('apply.error')}
          </span>
        )}
      </div>
    </form>
  )
}
