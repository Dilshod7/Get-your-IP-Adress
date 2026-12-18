'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleCheck, Clock, FileUp, Loader2, XCircle } from 'lucide-react'
import { useT } from '@/components/i18n-provider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DOC_KINDS, MAX_DOC_BYTES, type DocKind } from '@/lib/documents'
import type { DictKey } from '@/lib/i18n/en'
import { cn } from '@/lib/utils'

export type DocView = { id: number; status: string; filename: string; expiresAt: string | null; reviewNote: string | null }

/** Phone photos are often 5-10 MB; shrink them in the browser so uploads stay under the limit and are quick on mobile data. */
async function prepare(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.size < 900_000) return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  return blob ? new File([blob], `${file.name.replace(/\.\w+$/, '')}.jpg`, { type: 'image/jpeg' }) : file
}

function StatusChip({ status }: { status: string | null }) {
  const t = useT()
  const meta = {
    approved: { icon: CircleCheck, cls: 'bg-success/15 text-success', key: 'portal.docs.approved' },
    pending: { icon: Clock, cls: 'bg-primary/10 text-primary', key: 'portal.docs.pending' },
    rejected: { icon: XCircle, cls: 'bg-destructive/10 text-destructive', key: 'portal.docs.rejected' },
  }[status ?? ''] ?? { icon: FileUp, cls: 'bg-muted text-muted-foreground', key: 'portal.docs.missing' }
  const Icon = meta.icon
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', meta.cls)}>
      <Icon className="size-3.5" aria-hidden="true" />
      {t(meta.key as DictKey)}
    </span>
  )
}

function DocRow({ kind, doc }: { kind: DocKind; doc?: DocView }) {
  const t = useT()
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const isPhoto = kind === 'photo'

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const picked = fileRef.current?.files?.[0]
    if (!picked) return
    setBusy(true)
    setMessage(null)
    try {
      const file = await prepare(picked)
      if (file.size > MAX_DOC_BYTES) throw new Error('size')
      const body = new FormData()
      body.set('kind', kind)
      body.set('file', file)
      const expires = new FormData(form).get('expiresAt')
      if (typeof expires === 'string' && expires) body.set('expiresAt', expires)
      const res = await fetch('/api/driver/documents', { method: 'POST', body })
      if (!res.ok) throw new Error(res.status === 413 ? 'size' : res.status === 415 ? 'type' : 'err')
      setMessage({ ok: true, text: t('portal.docs.done') })
      form.reset()
      router.refresh()
    } catch (err) {
      const code = err instanceof Error ? err.message : 'err'
      setMessage({ ok: false, text: t(code === 'size' ? 'portal.docs.errSize' : code === 'type' ? 'portal.docs.errType' : 'portal.docs.err') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">{t(`portal.docs.${kind}` as DictKey)}</p>
        <StatusChip status={doc?.status ?? null} />
      </div>

      {doc && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
          <a href={`/api/files/driver-doc/${doc.id}`} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
            {t('portal.docs.view')}
          </a>
          <span className="truncate">{doc.filename}</span>
          {doc.expiresAt && (
            <span>
              {t('portal.docs.expires')}: {doc.expiresAt}
            </span>
          )}
        </p>
      )}
      {doc?.status === 'rejected' && doc.reviewNote && <p className="mt-2 text-xs text-destructive">{doc.reviewNote}</p>}

      <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor={`doc-${kind}`} className="sr-only">
            {t(`portal.docs.${kind}` as DictKey)}
          </Label>
          <Input
            ref={fileRef}
            id={`doc-${kind}`}
            type="file"
            required
            accept={isPhoto ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,application/pdf'}
            className="h-10 cursor-pointer text-xs file:mr-3 file:font-medium"
          />
          <p className="text-xs text-muted-foreground">{isPhoto ? t('portal.docs.photoHint') : t('portal.docs.hint')}</p>
        </div>
        {!isPhoto && (
          <div className="space-y-1.5">
            <Label htmlFor={`exp-${kind}`} className="text-xs">
              {t('portal.docs.expires')}
            </Label>
            <Input id={`exp-${kind}`} name="expiresAt" type="date" defaultValue={doc?.expiresAt ?? ''} className="h-10 w-40" />
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FileUp className="size-4" aria-hidden="true" />}
          {doc ? t('portal.docs.replace') : t('portal.docs.upload')}
        </button>
      </form>
      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={cn('mt-2 text-xs', message.ok ? 'text-success' : 'text-destructive')}>
          {message.text}
        </p>
      )}
    </li>
  )
}

export function DocumentsCard({ docs }: { docs: Partial<Record<DocKind, DocView>> }) {
  const t = useT()
  const complete = DOC_KINDS.every((k) => docs[k] && docs[k]!.status !== 'rejected')
  return (
    <div className="space-y-4">
      <p className={cn('text-sm', complete ? 'text-success' : 'text-muted-foreground')}>{complete ? t('portal.docs.done') : t('portal.docs.intro')}</p>
      <ul className="grid gap-3 lg:grid-cols-3">
        {DOC_KINDS.map((k) => (
          <DocRow key={k} kind={k} doc={docs[k]} />
        ))}
      </ul>
    </div>
  )
}
