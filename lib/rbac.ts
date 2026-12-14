export const PERMISSIONS = [
  'dashboard',
  'crm',
  'staff',
  'drivers',
  'companies',
  'trucks',
  'loads',
  'map',
  'cameras',
  'workshops',
  'finance',
  'tickets',
  'archive',
  'export',
  'settings',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const STAFF_ROLES = [
  'super_admin',
  'manager',
  'dispatcher',
  'accounting',
  'hr',
  'fleet_manager',
  'sales',
  'support',
  'analyst',
] as const

export const EXTERNAL_ROLES = ['driver', 'company'] as const

export type StaffRole = (typeof STAFF_ROLES)[number]
export type Role = StaffRole | (typeof EXTERNAL_ROLES)[number] | 'pending'

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Bosh administrator',
  manager: 'Menejer',
  dispatcher: 'Dispetcher',
  accounting: 'Buxgalteriya',
  hr: 'HR / Kadrlar',
  fleet_manager: 'Texnik / Avtopark',
  sales: 'Savdo menejeri',
  support: 'Qo‘llab-quvvatlash operatori',
  analyst: 'Tahlilchi (faqat ko‘rish)',
  driver: 'Haydovchi',
  company: 'Kompaniya / Yuk egasi',
  pending: 'Kutilmoqda',
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  dashboard: 'Boshqaruv paneli',
  crm: 'CRM so‘rovlar',
  staff: 'Xodimlar',
  drivers: 'Haydovchilar',
  companies: 'Kompaniyalar',
  trucks: 'Yuk mashinalari',
  loads: 'Yuklar',
  map: 'Jonli xarita',
  cameras: 'Kameralar',
  workshops: 'Ustaxonalar',
  finance: 'Kirim-chiqim',
  tickets: 'Yordam so‘rovlari',
  archive: 'Arxiv',
  export: 'Excel eksport',
  settings: 'Sozlamalar',
}

const ALL = [...PERMISSIONS]

export const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  super_admin: ALL,
  manager: ALL.filter((p) => p !== 'settings'),
  dispatcher: ['dashboard', 'crm', 'drivers', 'companies', 'trucks', 'loads', 'map', 'cameras', 'workshops', 'tickets', 'export'],
  accounting: ['dashboard', 'finance', 'staff', 'drivers', 'companies', 'loads', 'archive', 'export'],
  hr: ['dashboard', 'crm', 'staff', 'drivers', 'archive', 'export'],
  fleet_manager: ['dashboard', 'trucks', 'map', 'cameras', 'workshops', 'tickets', 'drivers'],
  sales: ['dashboard', 'crm', 'companies', 'loads', 'export'],
  support: ['dashboard', 'crm', 'tickets', 'drivers', 'map'],
  analyst: ['dashboard', 'map', 'loads', 'finance', 'archive', 'export'],
}

export function isStaffRole(role: string): role is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(role)
}

export function can(role: string, permission: Permission) {
  if (!isStaffRole(role)) return false
  return ROLE_PERMISSIONS[role].includes(permission)
}

/** Only super admins may grant super admin; managers may grant any other staff role. */
export function canAssignRole(actorRole: string, targetRole: string) {
  if (actorRole === 'super_admin') return true
  if (actorRole === 'manager') return targetRole !== 'super_admin'
  return false
}

export const TRUCK_STATUSES = ['moving', 'loading', 'idle', 'maintenance', 'offline'] as const
export const TRUCK_STATUS_LABELS: Record<string, string> = {
  moving: 'Yo‘lda',
  loading: 'Yuklanmoqda',
  idle: 'Bo‘sh',
  maintenance: 'Ta’mirda',
  offline: 'Aloqa yo‘q',
}

export const LOAD_STATUSES = ['open', 'assigned', 'accepted', 'in_transit', 'delivered', 'cancelled'] as const
export const LOAD_STATUS_LABELS: Record<string, string> = {
  open: 'Ochiq',
  assigned: 'Biriktirilgan',
  accepted: 'Haydovchi qabul qildi',
  in_transit: 'Yo‘lda',
  delivered: 'Yetkazildi',
  cancelled: 'Bekor qilindi',
}
