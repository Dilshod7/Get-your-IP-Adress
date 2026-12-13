import Link from 'next/link'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-8', className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M6 10l4.5 12L16 12l5.5 10L26 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-primary-foreground"
      />
    </svg>
  )
}

export function Logo({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn('flex items-center gap-2.5', className)} aria-label="WayGo Logistics">
      <LogoMark />
      <span className="font-heading text-sm font-semibold tracking-tight">
        WayGo <span className="font-normal opacity-70">Logistics</span>
      </span>
    </Link>
  )
}
