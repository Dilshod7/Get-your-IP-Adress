'use client'

import { useActionState } from 'react'
import { Send } from 'lucide-react'
import { FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import { selectClass } from '@/components/admin/styles'
import { CURRENCIES } from '@/lib/currencies'
import type { ActionState } from '@/lib/action-utils'

export function LoadForm({
  action,
  submitLabel = 'Yukni e’lon qilish',
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>
  submitLabel?: string
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {})
  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FormField name="title" label="Yuk nomi" required className="lg:col-span-2" />
        <FormField name="cargoType" label="Yuk turi" placeholder="Oziq-ovqat, konteyner…" />
        <FormField name="weightT" label="Og‘irlik (t)" type="number" step="0.1" min="0" />
        <FormField name="origin" label="Qayerdan (shahar, davlat)" required className="lg:col-span-2" />
        <FormField name="destination" label="Qayerga (shahar, davlat)" required className="lg:col-span-2" />
        <FormField name="pickupDate" label="Yuklash sanasi" type="date" />
        <FormField name="price" label="Narx" type="number" step="0.01" min="0" />
        <FormField name="currency" label="Valyuta">
          <select name="currency" defaultValue="USD" className={selectClass}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField name="contactPhone" label="Aloqa telefoni" type="tel" />
        <FormField name="notes" label="Izoh" className="sm:col-span-2 lg:col-span-4" />
      </div>
      <Notice state={state} />
      <SubmitButton>
        <Send className="size-4" aria-hidden="true" />
        {submitLabel}
      </SubmitButton>
    </form>
  )
}
