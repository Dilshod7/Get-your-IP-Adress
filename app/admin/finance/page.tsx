import { and, desc, eq, gte } from 'drizzle-orm'
import { Trash2 } from 'lucide-react'
import { db } from '@/lib/db'
import { transactions, user } from '@/lib/db/schema'
import { requireStaff } from '@/lib/session'
import { parseRange, rangeStart, RANGE_LABELS, type Range } from '@/lib/finance'
import { dailyFinance, totalsByCurrency } from '@/lib/stats'
import { deleteTransaction } from '@/app/admin/actions/finance'
import { FinanceChart } from '@/components/admin/finance-chart'
import { TransactionForm } from '@/components/admin/transaction-form'
import { SubmitButton } from '@/components/admin/form-bits'
import { Chip, Empty, formatDate, formatMoney, PageHeader, Panel, Stat, Tabs } from '@/components/admin/ui'

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ range?: string; cur?: string }> }) {
  await requireStaff('finance')
  const sp = await searchParams
  const range: Range = parseRange(sp.range)
  const since = rangeStart(range)

  const [totals, rows, drivers] = await Promise.all([
    totalsByCurrency(since),
    db
      .select({ t: transactions, driver: user.name })
      .from(transactions)
      .leftJoin(user, eq(user.id, transactions.driverUserId))
      .where(and(since ? gte(transactions.occurredAt, since) : undefined))
      .orderBy(desc(transactions.occurredAt))
      .limit(300),
    db.select({ id: user.id, name: user.name }).from(user).where(eq(user.role, 'driver')),
  ])

  const currency = totals.find((t) => t.currency === sp.cur)?.currency ?? totals[0]?.currency ?? 'USD'
  const series = await dailyFinance(currency)
  const main = totals.find((t) => t.currency === currency)

  return (
    <>
      <PageHeader title="Kirim-chiqim" description="Panel va Telegram bot orqali kiritilgan barcha moliyaviy yozuvlar." exportEntity="transactions" />

      <Tabs
        active={range}
        items={(Object.keys(RANGE_LABELS) as Range[]).map((r) => ({
          id: r,
          label: RANGE_LABELS[r],
          href: `/admin/finance?range=${r}${sp.cur ? `&cur=${sp.cur}` : ''}`,
        }))}
      />

      {totals.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {totals.map((t) => (
            <a
              key={t.currency}
              href={`/admin/finance?range=${range}&cur=${t.currency}`}
              aria-current={t.currency === currency ? 'true' : undefined}
              className={`rounded-lg border px-3 py-1 ${t.currency === currency ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}
            >
              {t.currency}
            </a>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label={`Kirim (${currency})`} value={formatMoney(main?.income ?? 0, currency)} tone="good" />
        <Stat label={`Chiqim (${currency})`} value={formatMoney(main?.expense ?? 0, currency)} />
        <Stat
          label={`Sof foyda (${currency})`}
          value={formatMoney((main?.income ?? 0) - (main?.expense ?? 0), currency)}
          tone={(main?.income ?? 0) - (main?.expense ?? 0) >= 0 ? 'good' : 'bad'}
        />
      </div>

      <Panel title={`Oxirgi 30 kun (${currency})`} className="mt-6">
        <FinanceChart data={series} currency={currency} />
      </Panel>

      <Panel title="Yangi yozuv" className="mt-6">
        <TransactionForm drivers={drivers} />
      </Panel>

      <Panel title={`Yozuvlar (${rows.length})`} className="mt-6">
        {rows.length === 0 ? (
          <Empty>Bu davrda yozuv yo‘q.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="pb-2 text-start font-medium">Sana</th>
                  <th className="pb-2 text-start font-medium">Turi</th>
                  <th className="pb-2 text-start font-medium">Toifa</th>
                  <th className="pb-2 text-start font-medium">Haydovchi</th>
                  <th className="pb-2 text-start font-medium">Izoh</th>
                  <th className="pb-2 text-end font-medium">Summa</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ t, driver }) => (
                  <tr key={t.id}>
                    <td className="py-2.5 whitespace-nowrap">{formatDate(t.occurredAt)}</td>
                    <td className="py-2.5">
                      <Chip tone={t.kind === 'income' ? 'good' : 'warn'}>{t.kind === 'income' ? 'Kirim' : 'Chiqim'}</Chip>
                    </td>
                    <td className="py-2.5">
                      {t.category}
                      {t.source === 'telegram' && <span className="ms-1 text-xs text-muted-foreground">(bot)</span>}
                    </td>
                    <td className="py-2.5">{driver ?? '—'}</td>
                    <td className="max-w-48 truncate py-2.5 text-muted-foreground">{t.description ?? ''}</td>
                    <td className={`py-2.5 text-end font-medium tabular-nums ${t.kind === 'income' ? 'text-success' : ''}`}>
                      {t.kind === 'income' ? '+' : '−'}
                      {formatMoney(t.amount, t.currency)}
                    </td>
                    <td className="py-2.5 text-end">
                      <form action={deleteTransaction}>
                        <input type="hidden" name="id" value={t.id} />
                        <SubmitButton variant="ghost" className="h-8 px-2">
                          <Trash2 className="size-4" aria-hidden="true" />
                          <span className="sr-only">O‘chirish</span>
                        </SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  )
}
