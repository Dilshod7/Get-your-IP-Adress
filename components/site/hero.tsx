import { ArrowRight } from 'lucide-react'
import { getDictionary } from '@/lib/i18n/server'
import { getPublicStats } from '@/lib/public-data'
import { LANGUAGES } from '@/lib/i18n/languages'

export async function Hero() {
  const { dict: t } = await getDictionary()
  const stats = await getPublicStats()

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink text-ink-foreground">
      <video
        className="absolute inset-0 -z-20 size-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="/images/hero-poster.png"
        aria-hidden="true"
      >
        <source src="/video/hero.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/70 to-ink/35" aria-hidden="true" />

      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-32 sm:px-6">
        <p className="animate-rise mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-widest backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {t['hero.eyebrow']}
        </p>
        <h1
          className="animate-rise max-w-4xl text-balance text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl"
          style={{ animationDelay: '0.1s' }}
        >
          {t['hero.title']}
        </h1>
        <p
          className="animate-rise mt-6 max-w-2xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg"
          style={{ animationDelay: '0.2s' }}
        >
          {t['hero.subtitle']}
        </p>
        <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '0.3s' }}>
          <a
            href="#apply"
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            {t['hero.ctaShipper']}
            <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </a>
          <a
            href="#apply"
            className="inline-flex h-12 items-center rounded-lg border border-white/30 bg-white/5 px-6 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/15"
          >
            {t['hero.ctaDriver']}
          </a>
        </div>

        <dl className="animate-rise mt-12 grid max-w-3xl grid-cols-3 gap-6 border-t border-white/20 pt-6" style={{ animationDelay: '0.4s' }}>
          {[
            { v: stats.trucks, l: t['hero.liveTrucks'] },
            { v: stats.openLoads, l: t['hero.openLoads'] },
            { v: LANGUAGES.length, l: t['hero.workshops'] },
          ].map((s) => (
            <div key={s.l}>
              <dt className="sr-only">{s.l}</dt>
              <dd>
                <span className="font-heading text-3xl font-semibold tabular-nums">{s.v}</span>
                <span className="mt-1 block text-xs text-white/70 sm:text-sm">{s.l}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
