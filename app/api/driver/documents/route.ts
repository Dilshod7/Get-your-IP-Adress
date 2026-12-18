import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { driverDocuments, user } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { isDocKind, MAX_DOC_BYTES, sniffMime } from '@/lib/documents'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const me = await getCurrentUser()
  if (!me || me.role !== 'driver') return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const form = await req.formData().catch(() => null)
  const kind = form?.get('kind')
  const file = form?.get('file')
  if (!form || !isDocKind(kind) || !(file instanceof File)) return NextResponse.json({ error: 'invalid' }, { status: 400 })
  if (file.size === 0 || file.size > MAX_DOC_BYTES) return NextResponse.json({ error: 'size' }, { status: 413 })

  const data = Buffer.from(await file.arrayBuffer())
  const mime = sniffMime(data)
  if (!mime || (kind === 'photo' && mime === 'application/pdf')) return NextResponse.json({ error: 'type' }, { status: 415 })

  const rawExpiry = form.get('expiresAt')
  const expiresAt = kind !== 'photo' && typeof rawExpiry === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry) ? rawExpiry : null
  const filename = file.name.replace(/[\\/]/g, '_').slice(0, 120) || 'file'

  const [row] = await db
    .insert(driverDocuments)
    .values({ userId: me.id, kind, filename, contentType: mime, size: data.length, data, expiresAt })
    .onConflictDoUpdate({
      target: [driverDocuments.userId, driverDocuments.kind],
      set: { filename, contentType: mime, size: data.length, data, expiresAt, status: 'pending', reviewNote: null, reviewedBy: null, reviewedAt: null, uploadedAt: new Date() },
    })
    .returning({ id: driverDocuments.id })

  if (kind === 'photo') await db.update(user).set({ image: `/api/files/driver-doc/${row.id}`, updatedAt: new Date() }).where(eq(user.id, me.id))
  await logActivity(me.id, 'upload', 'document', row.id, { kind })
  return NextResponse.json({ ok: true, id: row.id })
}
