import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/session'
import { isStaffRole } from '@/lib/rbac'

export default async function AfterLogin() {
  const u = await getCurrentUser()
  if (!u) redirect('/login?error=inactive')
  redirect(isStaffRole(u.role) ? '/admin' : '/portal')
}
