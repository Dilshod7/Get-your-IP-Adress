'use client'

import { useActionState } from 'react'
import { KeyRound, UserPlus } from 'lucide-react'
import { createPerson, resetPersonPassword } from '@/app/admin/actions/people'
import { CredentialsBox, FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import { selectClass } from '@/components/admin/styles'
import type { ActionState } from '@/lib/action-utils'

export function CreatePersonForm({ kind, roles }: { kind: 'staff' | 'driver' | 'company'; roles?: { value: string; label: string }[] }) {
  const [state, action] = useActionState<ActionState, FormData>(createPerson, {})
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FormField name="name" label="To‘liq ism" required />
        <FormField name="email" label="Email (login)" type="email" required />
        <FormField name="password" label="Parol (bo‘sh qolsa avtomatik)" type="text" placeholder="kamida 8 belgi" />
        <FormField name="phone" label="Telefon" type="tel" />
        <FormField name="country" label="Davlat" />
        <FormField name="city" label="Shahar" />
        {kind === 'staff' && (
          <>
            <FormField name="role" label="Rol" required>
              <select name="role" required className={selectClass} defaultValue="dispatcher">
                {roles?.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField name="position" label="Lavozim" />
            <FormField name="department" label="Bo‘lim" />
            <FormField name="salary" label="Oylik maosh" type="number" step="0.01" min="0" />
          </>
        )}
        {kind === 'driver' && <FormField name="licenseNo" label="Guvohnoma raqami" />}
        {kind === 'company' && <FormField name="companyName" label="Kompaniya nomi" />}
      </div>
      <Notice state={state} />
      {state.credentials && <CredentialsBox credentials={state.credentials} />}
      <SubmitButton>
        <UserPlus className="size-4" aria-hidden="true" />
        Akkaunt yaratish
      </SubmitButton>
    </form>
  )
}

export function ResetPasswordForm({ userId }: { userId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(resetPersonPassword, {})
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="userId" value={userId} />
      <SubmitButton variant="outline">
        <KeyRound className="size-4" aria-hidden="true" />
        Yangi parol yaratish
      </SubmitButton>
      <Notice state={state} />
      {state.credentials && <CredentialsBox credentials={state.credentials} />}
    </form>
  )
}
