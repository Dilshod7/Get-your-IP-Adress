import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { driverDocuments } from '@/lib/db/schema'
import { DOC_KINDS, type DocKind } from '@/lib/documents'

export type DocSummary = {
  id: number
  userId: string
  kind: DocKind
  filename: string
  contentType: string
  size: number
  status: string
  reviewNote: string | null
  expiresAt: string | null
  uploadedAt: Date
}

const columns = {
  id: driverDocuments.id,
  userId: driverDocuments.userId,
  kind: driverDocuments.kind,
  filename: driverDocuments.filename,
  contentType: driverDocuments.contentType,
  size: driverDocuments.size,
  status: driverDocuments.status,
  reviewNote: driverDocuments.reviewNote,
  expiresAt: driverDocuments.expiresAt,
  uploadedAt: driverDocuments.uploadedAt,
}

/** Metadata only; the file bytes are never loaded for listings. */
export async function docsForDrivers(userIds: string[]) {
  const map = new Map<string, Partial<Record<DocKind, DocSummary>>>()
  if (userIds.length === 0) return map
  const rows = await db.select(columns).from(driverDocuments).where(inArray(driverDocuments.userId, userIds))
  for (const r of rows) {
    const entry = map.get(r.userId) ?? {}
    entry[r.kind as DocKind] = r as DocSummary
    map.set(r.userId, entry)
  }
  return map
}

export async function docsForDriver(userId: string) {
  const rows = await db.select(columns).from(driverDocuments).where(eq(driverDocuments.userId, userId))
  const out: Partial<Record<DocKind, DocSummary>> = {}
  for (const r of rows) out[r.kind as DocKind] = r as DocSummary
  return out
}

/** A driver may accept loads once all three documents are uploaded and none was rejected. */
export function docsComplete(docs: Partial<Record<DocKind, DocSummary>>) {
  return DOC_KINDS.every((k) => docs[k] && docs[k]!.status !== 'rejected')
}

export function missingDocs(docs: Partial<Record<DocKind, DocSummary>>) {
  return DOC_KINDS.filter((k) => !docs[k] || docs[k]!.status === 'rejected')
}
