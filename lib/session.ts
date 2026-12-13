import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { can, isStaffRole, type Permission } from '@/lib/rbac'

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: string
  status: string
}

/** Returns the signed-in user only when their account is active. Role/status are read fresh from the DB. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const [row] = await db
    .select({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)
  if (!row || row.status !== 'active') return null
  return row
}

export async function requireStaff(permission?: Permission) {
  const u = await getCurrentUser()
  if (!u) redirect('/login')
  if (!isStaffRole(u.role)) redirect('/portal')
  if (permission && !can(u.role, permission)) redirect('/admin?denied=1')
  return u
}

export async function requireRole(role: 'driver' | 'company') {
  const u = await getCurrentUser()
  if (!u) redirect('/login')
  if (u.role !== role) redirect(isStaffRole(u.role) ? '/admin' : '/portal')
  return u
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertStaff(permission: Permission) {
  const u = await getCurrentUser()
  if (!u || !can(u.role, permission)) throw new Error('Ruxsat yo‘q')
  return u
}
