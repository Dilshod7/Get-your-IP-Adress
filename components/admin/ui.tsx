import Link from 'next/link'
import { Download } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getCurrentUser } from '@/lib/session'
import { can } from '@/lib/rbac'

export async function PageHeader({
  title,
  description,
  exportEntity,
  children,
}: {
  title: string
  description?: string
  exportEntity?: string
  children?: React.ReactNode
}) {
  const me = exportEntity ? await getCurrentUser() : null
  const canExport = Boolean(me && can(me.role, 'export'))
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold sm:text-2xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {exportEntity && canExport && (
          <a
            href={`/api/admin/export?entity=${exportEntity}`}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-accent"
          >
            <Download className="size-4" aria-hidden="true" />
            Excel
          </a>
        )}
      </div>
    </div>
  )
}

export function Panel({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-xl border border-border bg-card', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: 'good' | 'bad' | 'warn' }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-2 font-heading text-2xl font-semibold tabular-nums',
          tone === 'good' && 'text-success',
          tone === 'bad' && 'text-destructive',
          tone === 'warn' && 'text-primary',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const TONES: Record<string, string> = {
  good: 'bg-success/15 text-success',
  bad: 'bg-destructive/12 text-destructive',
  warn: 'bg-warning/25 text-foreground',
  info: 'bg-primary/12 text-primary',
  muted: 'bg-muted text-muted-foreground',
}

export function Chip({ tone = 'muted', children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone])}>{children}</span>
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{children}</p>
}

export function Tabs({ items, active }: { items: { href: string; label: string; id: string }[]; active: string }) {
  return (
    <div className="mb-5 flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="tablist">
      {items.map((i) => (
        <Link
          key={i.id}
          href={i.href}
          role="tab"
          aria-selected={active === i.id}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
            active === i.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {i.label}
        </Link>
      ))}
    </div>
  )
}

export { selectClass } from '@/components/admin/styles'

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return '—'
  return new Date(d).toLocaleString('uz-UZ', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatMoney(n: number | string | null | undefined, currency = 'USD') {
  const v = Number(n ?? 0)
  return `${v.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${currency}`
}
