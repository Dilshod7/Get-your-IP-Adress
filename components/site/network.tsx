import Image from 'next/image'
import { Camera, Satellite, Wrench } from 'lucide-react'
import { getDictionary } from '@/lib/i18n/server'

export async function Network() {
  const { dict: t } = await getDictionary()
  const points = [
    { icon: Satellite, text: t['network.point1'] },
    { icon: Wrench, text: t['network.point2'] },
    { icon: Camera, text: t['network.point3'] },
  ]
  return (
    <section id="network" className="scroll-mt-16 bg-ink py-20 text-ink-foreground sm:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['network.eyebrow']}</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold sm:text-4xl">{t['network.title']}</h2>
          <p className="mt-5 max-w-xl text-pretty leading-relaxed text-white/75">{t['network.body']}</p>
          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                </span>
                <span className="pt-1.5 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15">
          <Image src="/images/svc-port.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          <div className="absolute inset-0 bg-ink/40" aria-hidden="true" />
          {[
            { l: '22%', tp: '38%', c: 'bg-success' },
            { l: '48%', tp: '58%', c: 'bg-primary' },
            { l: '70%', tp: '30%', c: 'bg-primary' },
            { l: '36%', tp: '72%', c: 'bg-warning' },
          ].map((d, i) => (
            <span key={i} className="absolute" style={{ left: d.l, top: d.tp }} aria-hidden="true">
              <span className={`absolute -inset-2 animate-ping rounded-full opacity-40 ${d.c}`} />
              <span className={`relative block size-3 rounded-full border-2 border-white ${d.c}`} />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
