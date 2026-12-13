'use client'

import { useActionState } from 'react'
import { KeyRound } from 'lucide-react'
import { changeOwnPassword } from '@/app/admin/actions/account'
import { FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import type { ActionState } from '@/lib/action-utils'

export function ChangePasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changeOwnPassword, {})
  return (
    <form action={action} className="max-w-md space-y-4">
      <FormField name="currentPassword" label="Joriy parol" type="password" required />
      <FormField name="newPassword" label="Yangi parol (kamida 10 belgi)" type="password" required />
      <FormField name="confirmPassword" label="Yangi parolni takrorlang" type="password" required />
      <Notice state={state} />
      <SubmitButton>
        <KeyRound className="size-4" aria-hidden="true" />
        Parolni almashtirish
      </SubmitButton>
    </form>
  )
}
