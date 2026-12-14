import { Check, X } from 'lucide-react'
import { reviewDocument } from '@/app/admin/actions/documents'
import { SubmitButton } from '@/components/admin/form-bits'
import { Chip, formatDate } from '@/components/admin/ui'
import { Input } from '@/components/ui/input'
import { DOC_KINDS, DOC_LABELS, type DocKind } from '@/lib/documents'
import type { DocSummary } from '@/lib/driver-docs'

const STATUS_LABEL: Record<string, string> = { pending: 'Tekshiruvda', approved: 'Tasdiqlangan', rejected: 'Rad etilgan' }
const STATUS_TONE: Record<string, 'warn' | 'good' | 'bad'> = { pending: 'warn', approved: 'good', rejected: 'bad' }

export function DocsReview({ docs }: { docs: Partial<Record<DocKind, DocSummary>> }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Hujjatlar</p>
      <ul className="grid gap-3">
        {DOC_KINDS.map((kind) => {
          const d = docs[kind]
          return (
            <li key={kind} className="rounded-lg border border-border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{DOC_LABELS[kind]}</span>
                {d ? <Chip tone={STATUS_TONE[d.status] ?? 'muted'}>{STATUS_LABEL[d.status] ?? d.status}</Chip> : <Chip tone="muted">Yuklanmagan</Chip>}
              </div>
              {d && (
                <>
                  <p className="mt-2 text-xs text-muted-foreground">
                    <a href={`/api/files/driver-doc/${d.id}`} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                      Ko‘rish
                    </a>{' '}
                    · {formatDate(d.uploadedAt)}
                    {d.expiresAt ? ` · muddati: ${d.expiresAt}` : ''}
                  </p>
                  {d.status === 'rejected' && d.reviewNote && <p className="mt-1 text-xs text-destructive">{d.reviewNote}</p>}
                  <form action={reviewDocument} className="mt-3 space-y-2">
                    <input type="hidden" name="docId" value={d.id} />
                    <Input name="note" placeholder="Rad etish sababi (ixtiyoriy)" aria-label="Rad etish sababi" className="h-8 text-xs" />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        name="decision"
                        value="approve"
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90"
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        Tasdiqlash
                      </button>
                      <button
                        type="submit"
                        name="decision"
                        value="reject"
                        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-destructive/30 px-3 text-xs font-medium text-destructive hover:bg-destructive/10"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                        Rad etish
                      </button>
                    </div>
                  </form>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
