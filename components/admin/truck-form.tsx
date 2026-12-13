'use client'

import { useActionState } from 'react'
import { Plus } from 'lucide-react'
import { createTruck } from '@/app/admin/actions/trucks'
import { FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import { selectClass } from '@/components/admin/styles'
import type { ActionState } from '@/lib/action-utils'

export function CreateTruckForm({ drivers }: { drivers: { id: string; name: string }[] }) {
  const [state, action] = useActionState<ActionState, FormData>(createTruck, {})
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FormField name="plate" label="Davlat raqami" required />
        <FormField name="model" label="Model" placeholder="Volvo FH 500" />
        <FormField name="trailerType" label="Tirkama turi" placeholder="Tent, refrijerator…" />
        <FormField name="capacityT" label="Yuk sig‘imi (t)" type="number" step="0.1" min="0" />
        <FormField name="driverUserId" label="Haydovchi">
          <select name="driverUserId" defaultValue="" className={selectClass}>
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
        <span className="block text-xs font-medium leading-none">Kameralar (har qatorda: Nom | https://… oqim manzili)</span>
        <textarea
          name="cameras"
          rows={3}
          placeholder={'Old kamera | https://example.com/cam1/index.m3u8\nOrqa kamera | https://example.com/cam2.mjpg'}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      <Notice state={state} />
      <SubmitButton>
        <Plus className="size-4" aria-hidden="true" />
        Mashina qo‘shish
      </SubmitButton>
    </form>
  )
}
