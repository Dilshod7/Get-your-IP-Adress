'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Copy, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { ActionState } from '@/lib/action-utils'

export function SubmitButton({
  children,
  variant = 'primary',
  className,
}: {
  children: React.ReactNode
  variant?: 'primary' | 'outline' | 'danger' | 'ghost'
  className?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-opacity disabled:opacity-60',
        variant === 'primary' && 'bg-primary text-primary-foreground hover:opacity-90',
        variant === 'outline' && 'border border-border bg-card hover:bg-accent',
        variant === 'danger' && 'border border-destructive/30 text-destructive hover:bg-destructive/10',
        variant === 'ghost' && 'text-muted-foreground hover:bg-accent',
        className,
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function FormField({
  name,
  label,
  type = 'text',
  required,
  defaultValue,
  placeholder,
  children,
  className,
  step,
  min,
}: {
  name: string
  label: string
  type?: string
  required?: boolean
  defaultValue?: string | number | null
  placeholder?: string
  children?: React.ReactNode
  className?: string
  step?: string
  min?: string
}) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      <span className="block text-xs font-medium leading-none">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      {children ?? (
        <Input
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue ?? undefined}
          placeholder={placeholder}
          step={step}
          min={min}
          className="h-9"
        />
      )}
    </label>
  )
}

export function Notice({ state }: { state: ActionState }) {
  if (!state.error && !state.ok) return null
  return (
    <p
      role={state.error ? 'alert' : 'status'}
      className={cn('rounded-lg px-3 py-2 text-sm', state.error ? 'bg-destructive/10 text-destructive' : 'bg-success/12 text-success')}
    >
      {state.error ?? state.ok}
    </p>
  )
}

export function CredentialsBox({ credentials }: { credentials: NonNullable<ActionState['credentials']> }) {
  const [copied, setCopied] = useState(false)
  const text = `WayGo Logistics\nLogin: ${credentials.email}\nParol: ${credentials.password}`
  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-primary">Kirish ma’lumotlari (faqat bir marta ko‘rsatiladi)</p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Login</dt>
          <dd className="font-mono">{credentials.email}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Parol</dt>
          <dd className="font-mono">{credentials.password}</dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={copy}
        className="mt-3 inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-accent"
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        {copied ? 'Nusxalandi' : 'Nusxalash'}
      </button>
    </div>
  )
}

export function Collapsible({ summary, children, className }: { summary: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <details className={cn('group rounded-lg border border-border bg-card', className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      <div className="border-t border-border p-4">{children}</div>
    </details>
  )
}
