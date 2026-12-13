import type { Metadata } from 'next'
import { requireStaff } from '@/lib/session'
import { can, ROLE_LABELS, type Permission, type Role } from '@/lib/rbac'
import { AdminSidebar, type NavItem } from '@/components/admin/sidebar'

export const metadata: Metadata = { title: 'Boshqaruv paneli', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const NAV: (NavItem & { perm: Permission })[] = [
  { href: '/admin', label: 'Bosh sahifa', icon: 'dashboard', perm: 'dashboard' },
  { href: '/admin/crm', label: 'CRM so‘rovlar', icon: 'crm', perm: 'crm' },
  { href: '/admin/loads', label: 'Yuklar', icon: 'loads', perm: 'loads' },
  { href: '/admin/map', label: 'Jonli xarita', icon: 'map', perm: 'map' },
  { href: '/admin/trucks', label: 'Mashinalar', icon: 'trucks', perm: 'trucks' },
  { href: '/admin/cameras', label: 'Kameralar', icon: 'cameras', perm: 'cameras' },
  { href: '/admin/workshops', label: 'Ustaxonalar', icon: 'workshops', perm: 'workshops' },
  { href: '/admin/drivers', label: 'Haydovchilar', icon: 'drivers', perm: 'drivers' },
  { href: '/admin/companies', label: 'Kompaniyalar', icon: 'companies', perm: 'companies' },
  { href: '/admin/staff', label: 'Xodimlar', icon: 'staff', perm: 'staff' },
  { href: '/admin/finance', label: 'Kirim-chiqim', icon: 'finance', perm: 'finance' },
  { href: '/admin/tickets', label: 'Yordam so‘rovlari', icon: 'tickets', perm: 'tickets' },
  { href: '/admin/archive', label: 'Arxiv', icon: 'archive', perm: 'archive' },
  { href: '/admin/settings', label: 'Sozlamalar', icon: 'settings', perm: 'settings' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff()
  const items = NAV.filter((n) => can(me.role, n.perm)).map(({ perm: _perm, ...item }) => item)
  return (
    <div dir="ltr" lang="uz" className="flex min-h-svh flex-col bg-background lg:flex-row">
      <AdminSidebar items={items} userName={me.name} roleLabel={ROLE_LABELS[me.role as Role] ?? me.role} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  )
}
