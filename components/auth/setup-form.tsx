'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { createFirstAdmin, type SetupState } from '@/app/setup/actions'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function SetupForm() {
  const [state, action, pending] = useActionState<SetupState, FormData>(createFirstAdmin, {})

  if (state.ok) {
    return (
      <div className="mt-6 space-y-4" role="status">
        <p className="text-sm">Administrator yaratildi. Endi tizimga kirishingiz mumkin.</p>
        <Link href="/login" className="flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
          Kirish
        </Link>
      </div>
    )
  }

  return (
    <form action={action} className="mt-6 space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="key">Sozlash kaliti</Label>
        <Input id="key" name="key" type="password" required autoComplete="off" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">Ism</Label>
        <Input id="name" name="name" required autoComplete="name" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email (login)</Label>
        <Input id="email" name="email" type="email" required autoComplete="username" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Parol (kamida 10 belgi)</Label>
        <Input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="h-10" />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Administrator yaratish
      </button>
    </form>
  )
}
