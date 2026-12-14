import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { driverDocuments } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { can, isStaffRole } from '@/lib/rbac'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser()
  if (!me) return new Response('Unauthorized', { status: 401 })
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id)) return new Response('Not found', { status: 404 })

  const [doc] = await db.select().from(driverDocuments).where(eq(driverDocuments.id, id)).limit(1)
  if (!doc) return new Response('Not found', { status: 404 })
  const allowed = doc.userId === me.id || (isStaffRole(me.role) && can(me.role, 'drivers'))
  if (!allowed) return new Response('Forbidden', { status: 403 })

  return new Response(new Uint8Array(doc.data), {
    headers: {
      'Content-Type': doc.contentType,
      'Content-Length': String(doc.size),
      'Content-Disposition': `inline; filename="${doc.kind}-${doc.id}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; sandbox",
    },
  })
}
