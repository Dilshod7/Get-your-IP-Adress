import Image from 'next/image'
import { getDictionary } from '@/lib/i18n/server'
import type { DictKey } from '@/lib/i18n/en'

const SERVICES: { key: string; img: string; featured?: boolean }[] = [
  { key: 'road', img: '/images/svc-road.png', featured: true },
  { key: 'reefer', img: '/images/svc-reefer.png' },
  { key: 'heavy', img: '/images/svc-heavy.png' },
  { key: 'port', img: '/images/svc-port.png' },
  { key: 'warehouse', img: '/images/svc-warehouse.png' },
]

export async function Services() {
  const { dict: t } = await getDictionary()
  return (
    <section id="services" className="scroll-mt-16 bg-background py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['services.eyebrow']}</p>
        <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold sm:text-4xl">{t['services.title']}</h2>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {SERVICES.map((s, i) => (
            <article
              key={s.key}
              className={`group relative flex min-h-72 overflow-hidden rounded-2xl bg-ink text-ink-foreground ${
                s.featured ? 'md:col-span-2 md:row-span-1 md:min-h-80' : ''
              } ${i === 4 ? 'md:col-span-1' : ''}`}
            >
              <Image
                src={s.img}
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent" aria-hidden="true" />
              <div className="relative mt-auto p-6">
                <h3 className="text-lg font-semibold">{t[`services.${s.key}.title` as DictKey]}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75">{t[`services.${s.key}.body` as DictKey]}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
