import { ArrowRight, Send } from 'lucide-react'
import { getDictionary } from '@/lib/i18n/server'
import { getPublicLoads } from '@/lib/public-data'

export async function LoadBoard() {
  const { dict: t } = await getDictionary()
  const items = await getPublicLoads(6)
  const channel = process.env.TELEGRAM_CHANNEL_ID
  const channelUrl = channel?.startsWith('@') ? `https://t.me/${channel.slice(1)}` : null

  return (
    <section id="loads" className="scroll-mt-16 bg-background py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['board.eyebrow']}</p>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold sm:text-4xl">{t['board.title']}</h2>
            <p className="mt-4 max-w-xl text-pretty text-muted-foreground">{t['board.body']}</p>
          </div>
          {channelUrl && (
            <a
              href={channelUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-sm font-semibold text-ink-foreground hover:opacity-90"
            >
              <Send className="size-4" aria-hidden="true" />
              {t['board.telegram']}
            </a>
          )}
        </div>

        {items.length === 0 ? (
          <p className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
            {t['board.empty']}
          </p>
        ) : (
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((l) => (
              <li key={l.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <span className="truncate">{l.origin}</span>
                  <ArrowRight className="size-4 shrink-0 text-primary rtl:rotate-180" aria-hidden="true" />
                  <span className="truncate">{l.destination}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{l.title}</p>
                <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4 text-xs">
                  <div>
                    <dt className="text-muted-foreground">{t['board.weight']}</dt>
                    <dd className="mt-0.5 font-semibold">{l.weightT ? `${l.weightT} t` : '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t['board.pickup']}</dt>
                    <dd className="mt-0.5 font-semibold">{l.pickupDate ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t['board.price']}</dt>
                    <dd className="mt-0.5 font-semibold text-primary">{l.price ? `${l.price} ${l.currency}` : '—'}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
