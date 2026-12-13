import { NextResponse } from 'next/server'
import { eq, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { applications, supportTickets } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { can, isStaffRole } from '@/lib/rbac'

export const dynamic = 'force-dynamic'

export async function GET() {
  const me = await getCurrentUser()
  if (!me || !isStaffRole(me.role)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const [apps, tickets] = await Promise.all([
    can(me.role, 'crm')
      ? db.select({ n: sql<number>`count(*)::int` }).from(applications).where(eq(applications.status, 'pending'))
      : Promise.resolve([{ n: 0 }]),
    can(me.role, 'tickets')
      ? db.select({ n: sql<number>`count(*)::int` }).from(supportTickets).where(ne(supportTickets.status, 'resolved'))
      : Promise.resolve([{ n: 0 }]),
  ])
  return NextResponse.json({ applications: apps[0]?.n ?? 0, tickets: tickets[0]?.n ?? 0 })
}
