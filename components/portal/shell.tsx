'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/site/language-switcher'
import { useT } from '@/components/i18n-provider'
import { authClient } from '@/lib/auth-client'

export function PortalShell({ title, userName, children }: { title: string; userName: string; children: React.ReactNode }) {
  const t = useT()
  const router = useRouter()

  async function signOut() {
    await authClient.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="bg-ink text-ink-foreground">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="/portal" />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={signOut}
              className="flex h-9 items-center gap-2 rounded-lg border border-white/20 px-3 text-sm hover:bg-white/10"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t('portal.signOut')}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-sm text-muted-foreground">{userName}</p>
        <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
        <div className="mt-6">{children}</div>
      </main>
    </div>
  )
}
