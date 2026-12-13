'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { approveApplication, rejectApplication } from '@/app/admin/actions/crm'
import { CredentialsBox, Notice, SubmitButton } from '@/components/admin/form-bits'
import type { ActionState } from '@/lib/action-utils'

export function ApplicationActions({ id }: { id: number }) {
  const router = useRouter()
  const [state, action] = useActionState<ActionState, FormData>(approveApplication, {})

  if (state.credentials) {
    return (
      <div className="space-y-3">
        <Notice state={state} />
        <CredentialsBox credentials={state.credentials} />
        <button
          type="button"
          onClick={() => router.refresh()}
          className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-accent"
        >
          Tayyor, nusxaladim
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <Notice state={state} />
      <div className="flex flex-wrap items-end gap-3">
        <form action={action}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton>
            <Check className="size-4" aria-hidden="true" />
            Tasdiqlash va akkaunt yaratish
          </SubmitButton>
        </form>
        <form action={rejectApplication} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <input
            name="note"
            placeholder="Rad etish sababi (ixtiyoriy)"
            aria-label="Rad etish sababi"
            className="h-9 w-56 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <SubmitButton variant="danger">Rad etish</SubmitButton>
        </form>
      </div>
    </div>
  )
}
