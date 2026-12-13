'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/site/language-switcher'
import { useT } from '@/components/i18n-provider'
import { authClient } from '@/lib/auth-client'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginForm({ inactive }: { inactive: boolean }) {
  const t = useT()
  const router = useRouter()
  const [error, setError] = useState(inactive)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(false)
    setErrorCode(null)
    setBusy(true)
    const f = new FormData(e.currentTarget)
    const { error: err } = await authClient.signIn.email({
      email: String(f.get('email') ?? '').trim(),
      password: String(f.get('password') ?? ''),
    })
    if (err) {
      setError(true)
      // Only a wrong email/password is shown as such; any other failure keeps its code visible so it is not mistaken for bad credentials.
      if (err.code !== 'INVALID_EMAIL_OR_PASSWORD') setErrorCode(err.code ?? String(err.status ?? 'UNKNOWN'))
      setBusy(false)
      return
    }
    router.push('/after-login')
    router.refresh()
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden bg-ink p-10 text-ink-foreground lg:flex lg:flex-col lg:justify-between">
        <Logo />
        <div>
          <p className="font-heading text-3xl font-semibold leading-tight text-balance">{t('hero.title')}</p>
          <p className="mt-4 max-w-md text-white/70">{t('footer.tagline')}</p>
        </div>
        <p className="text-sm text-white/50">© {new Date().getFullYear()} WayGo Logistics</p>
      </div>

      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Logo className="lg:invisible" />
          <LanguageSwitcher tone="light" />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center">
          <h1 className="text-2xl font-semibold">{t('login.title')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('login.subtitle')}</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{t('login.email')}</Label>
              <Input id="email" name="email" type="email" required autoComplete="username" className="h-11" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{t('login.password')}</Label>
              <Input id="password" name="password" type="password" required autoComplete="current-password" className="h-11" />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {t('login.error')}
                {errorCode && <span className="mt-1 block text-xs text-muted-foreground">Kod: {errorCode}</span>}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {t('login.submit')}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted-foreground">
            {t('login.noAccount')}{' '}
            <Link href="/#apply" className="font-medium text-primary hover:underline">
              {t('login.apply')}
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
