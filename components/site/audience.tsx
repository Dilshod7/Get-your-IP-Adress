import Image from 'next/image'
import { Check } from 'lucide-react'
import { getDictionary } from '@/lib/i18n/server'
import type { DictKey } from '@/lib/i18n/en'

export async function Steps() {
  const { dict: t } = await getDictionary()
  return (
    <section className="bg-secondary py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['steps.eyebrow']}</p>
        <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold sm:text-4xl">{t['steps.title']}</h2>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <li key={n} className="bg-card p-6">
              <span className="flex size-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-ink-foreground">
                {n}
              </span>
              <h3 className="mt-4 font-semibold">{t[`steps.${n}.title` as DictKey]}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t[`steps.${n}.body` as DictKey]}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-sm">
      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{children}</span>
    </li>
  )
}

export async function Audience() {
  const { dict: t } = await getDictionary()
  return (
    <>
      <section id="drivers" className="scroll-mt-16 bg-background py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src="/images/driver-cab.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['drivers.eyebrow']}</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold sm:text-4xl">{t['drivers.title']}</h2>
            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">{t['drivers.body']}</p>
            <ul className="mt-6 space-y-3">
              <Feature>{t['drivers.f1']}</Feature>
              <Feature>{t['drivers.f2']}</Feature>
              <Feature>{t['drivers.f3']}</Feature>
            </ul>
          </div>
        </div>
      </section>

      <section id="companies" className="scroll-mt-16 bg-secondary py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t['companies.eyebrow']}</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold sm:text-4xl">{t['companies.title']}</h2>
            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">{t['companies.body']}</p>
            <ul className="mt-6 space-y-3">
              <Feature>{t['companies.f1']}</Feature>
              <Feature>{t['companies.f2']}</Feature>
              <Feature>{t['companies.f3']}</Feature>
            </ul>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <Image src="/images/svc-warehouse.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  )
}
