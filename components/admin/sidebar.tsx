'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import useSWR from 'swr'
import {
  Archive,
  Banknote,
  Building2,
  Camera,
  ClipboardList,
  LayoutDashboard,
  KeyRound,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  Menu,
  Package,
  Settings,
  Truck,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { Logo } from '@/components/logo'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

const ICONS = {
  dashboard: LayoutDashboard,
  crm: ClipboardList,
  loads: Package,
  map: MapIcon,
  trucks: Truck,
  cameras: Camera,
  workshops: Wrench,
  drivers: Users,
  companies: Building2,
  staff: UserCog,
  finance: Banknote,
  tickets: LifeBuoy,
  archive: Archive,
  settings: Settings,
}

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS }

const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : { applications: 0, tickets: 0 }))

export function AdminSidebar({ items, userName, roleLabel }: { items: NavItem[]; userName: string; roleLabel: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const { data } = useSWR<{ applications: number; tickets: number }>('/api/admin/counts', fetcher, { refreshInterval: 15000 })

  async function signOut() {
    await authClient.signOut()
    router.push('/login')
    router.refresh()
  }

  const badgeFor = (icon: string) => (icon === 'crm' ? data?.applications : icon === 'tickets' ? data?.tickets : 0) || 0

  const nav = (
    <nav aria-label="Admin" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {items.map((item) => {
        const Icon = ICONS[item.icon]
        const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href)
        const count = badgeFor(item.icon)
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
            )}
          >
            <Icon className={cn('size-4', active && 'text-sidebar-primary')} aria-hidden="true" />
            <span className="flex-1">{item.label}</span>
            {count > 0 && (
              <span className="rounded-full bg-sidebar-primary px-2 py-0.5 text-xs font-semibold text-sidebar-primary-foreground">{count}</span>
            )}
          </Link>
        )
      })}
    </nav>
  )

  const footer = (
    <div className="border-t border-sidebar-border p-4">
      <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{userName}</p>
      <p className="truncate text-xs text-sidebar-foreground/60">{roleLabel}</p>
      <Link
        href="/admin/account"
        onClick={() => setOpen(false)}
        className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-sidebar-border text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent"
      >
        <KeyRound className="size-4" aria-hidden="true" />
        Parolni almashtirish
      </Link>
      <button
        type="button"
        onClick={signOut}
        className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-sidebar-border text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Chiqish
      </button>
    </div>
  )

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-sidebar px-4 text-sidebar-foreground lg:hidden">
        <Logo href="/admin" />
        <button
          type="button"
          aria-label="Menyu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex size-9 items-center justify-center rounded-lg border border-sidebar-border"
        >
          {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-14 z-20 flex flex-col bg-sidebar text-sidebar-foreground lg:hidden">
          {nav}
          {footer}
        </div>
      )}

      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center border-b border-sidebar-border px-5">
          <Logo href="/admin" />
        </div>
        {nav}
        {footer}
      </aside>
    </>
  )
}
