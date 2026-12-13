import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/auth/login-form'
import { getCurrentUser } from '@/lib/session'
import { isStaffRole } from '@/lib/rbac'

export const metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await getCurrentUser()
  if (u) redirect(isStaffRole(u.role) ? '/admin' : '/portal')
  const { error } = await searchParams
  return <LoginForm inactive={error === 'inactive'} />
}
