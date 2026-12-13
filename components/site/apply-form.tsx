'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useT } from '@/components/i18n-provider'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { DictKey } from '@/lib/i18n/en'

type ApplicantType = 'driver' | 'carrier' | 'shipper'

function Field({ name, label, type = 'text', required, autoComplete }: { name: string; label: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`f-${name}`}>{label}</Label>
      <Input id={`f-${name}`} name={name} type={type} required={required} autoComplete={autoComplete} className="h-10" />
    </div>
  )
}

export function ApplyForm() {
  const t = useT()
  const [type, setType] = useState<ApplicantType>('driver')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setState('sending')
    const data = Object.fromEntries(new FormData(form).entries())
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, type }),
      })
      if (!res.ok) throw new Error('failed')
      form.reset()
      setState('done')
    } catch {
      setState('error')
    }
  }

  const types: { id: ApplicantType; label: DictKey }[] = [
    { id: 'driver', label: 'apply.type.driver' },
    { id: 'carrier', label: 'apply.type.carrier' },
    { id: 'shipper', label: 'apply.type.shipper' },
  ]

  return (
    <section id="apply" className="scroll-mt-16 bg-ink py-20 text-ink-foreground sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t('apply.eyebrow')}</p>
          <h2 className="mt-3 text-balance text-3xl font-semibold sm:text-4xl">{t('apply.title')}</h2>
          <p className="mt-5 text-pretty leading-relaxed text-white/75">{t('apply.body')}</p>
        </div>

        <div className="rounded-2xl bg-card p-6 text-card-foreground sm:p-8 lg:col-span-3">
          {state === 'done' ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center" role="status">
              <CheckCircle2 className="size-12 text-success" aria-hidden="true" />
              <p className="max-w-sm text-pretty font-medium">{t('apply.success')}</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5">
              <div role="radiogroup" aria-label={t('apply.title')} className="grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
                {types.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={type === o.id}
                    onClick={() => setType(o.id)}
                    className={cn(
                      'rounded-lg px-2 py-2.5 text-sm font-medium transition-colors',
                      type === o.id ? 'bg-ink text-ink-foreground shadow' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t(o.label)}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="fullName" label={t('apply.fullName')} required autoComplete="name" />
                {type !== 'driver' && <Field name="companyName" label={t('apply.companyName')} required autoComplete="organization" />}
                <Field name="email" label={t('apply.email')} type="email" required autoComplete="email" />
                <Field name="phone" label={t('apply.phone')} type="tel" required autoComplete="tel" />
                <Field name="country" label={t('apply.country')} autoComplete="country-name" />
                <Field name="city" label={t('apply.city')} autoComplete="address-level2" />
                {type === 'driver' && (
                  <>
                    <Field name="truckPlate" label={t('apply.truckPlate')} />
                    <Field name="truckModel" label={t('apply.truckModel')} />
                    <Field name="license" label={t('apply.license')} />
                    <Field name="experience" label={t('apply.experience')} />
                  </>
                )}
                {type === 'carrier' && <Field name="fleetSize" label={t('apply.fleetSize')} />}
                {type !== 'driver' && <Field name="cargoTypes" label={t('apply.cargoTypes')} />}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="f-message">{t('apply.message')}</Label>
                <Textarea id="f-message" name="message" rows={3} />
              </div>

              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

              {state === 'error' && (
                <p role="alert" className="text-sm text-destructive">
                  {t('apply.error')}
                </p>
              )}

              <button
                type="submit"
                disabled={state === 'sending'}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {state === 'sending' && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {state === 'sending' ? t('apply.sending') : t('apply.submit')}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
