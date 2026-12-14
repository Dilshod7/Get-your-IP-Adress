'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { driverDocuments } from '@/lib/db/schema'
import { assertStaff } from '@/lib/session'
import { logActivity } from '@/lib/accounts'
import { notifyDriver } from '@/lib/notify'
import { DOC_LABELS, isDocKind } from '@/lib/documents'
import { str } from '@/lib/action-utils'

export async function reviewDocument(fd: FormData) {
  const actor = await assertStaff('drivers')
  const id = Number(str(fd, 'docId'))
  const decision = str(fd, 'decision') === 'reject' ? 'rejected' : 'approved'
  const note = str(fd, 'note').slice(0, 300)
  const [doc] = await db.select({ userId: driverDocuments.userId, kind: driverDocuments.kind }).from(driverDocuments).where(eq(driverDocuments.id, id)).limit(1)
  if (!doc) return

  await db
    .update(driverDocuments)
    .set({ status: decision, reviewNote: decision === 'rejected' ? note || null : null, reviewedBy: actor.id, reviewedAt: new Date() })
    .where(eq(driverDocuments.id, id))
  await logActivity(actor.id, decision === 'approved' ? 'approve' : 'reject', 'document', id, { kind: doc.kind })

  if (decision === 'rejected' && isDocKind(doc.kind)) {
    await notifyDriver(doc.userId, `${DOC_LABELS[doc.kind]} rad etildi${note ? `: ${note}` : ''}. Kabinetdan qayta yuklang.`)
  }
  revalidatePath('/admin/drivers')
}
