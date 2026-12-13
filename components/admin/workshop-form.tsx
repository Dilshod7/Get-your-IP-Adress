'use client'

import { useActionState } from 'react'
import { Plus } from 'lucide-react'
import { addWorkshop } from '@/app/admin/actions/support'
import { FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import type { ActionState } from '@/lib/action-utils'

export function WorkshopForm() {
  const [state, action] = useActionState<ActionState, FormData>(addWorkshop, {})
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FormField name="name" label="Nomi" required />
        <FormField name="phone" label="Telefon" type="tel" />
        <FormField name="country" label="Davlat" />
        <FormField name="city" label="Shahar" />
        <FormField name="address" label="Manzil" className="lg:col-span-2" />
        <FormField name="lat" label="Kenglik (ixtiyoriy)" type="number" step="any" />
        <FormField name="lng" label="Uzunlik (ixtiyoriy)" type="number" step="any" />
        <FormField name="services" label="Xizmatlar" className="lg:col-span-2" placeholder="Dvigatel, tormoz, shina, diagnostika" />
        <FormField name="rating" label="Reyting (0–9.9)" type="number" step="0.1" min="0" />
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" name="open24h" className="size-4 accent-primary" />
          24/7 ishlaydi
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Koordinatalar kiritilmasa, manzil bo‘yicha joylashuv avtomatik aniqlanadi.</p>
      <Notice state={state} />
      <SubmitButton>
        <Plus className="size-4" aria-hidden="true" />
        Ustaxona qo‘shish
      </SubmitButton>
    </form>
  )
}
