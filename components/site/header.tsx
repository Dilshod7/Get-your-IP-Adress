'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { Logo } from '@/components/logo'
import { LanguageSwitcher } from '@/components/site/language-switcher'
import { useT } from '@/components/i18n-provider'
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from '@/lib/contact'
import { cn } from '@/lib/utils'

export function SiteHeader() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = [
    { href: '#services', label: t('nav.services') },
    { href: '#network', label: t('nav.network') },
    { href: '#loads', label: t('nav.loads') },
    { href: '#drivers', label: t('nav.drivers') },
    { href: '#companies', label: t('nav.companies') },
  ]

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-colors',
        scrolled || open ? 'bg-ink/95 text-ink-foreground backdrop-blur' : 'bg-transparent text-white',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-6 text-sm lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="opacity-80 transition-opacity hover:opacity-100">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <a href={CONTACT_PHONE_HREF} className="mr-2 text-sm opacity-80 transition-opacity hover:opacity-100">
            {CONTACT_PHONE_DISPLAY}
          </a>
          <LanguageSwitcher />
          <Link
            href="/login"
            className="flex h-9 items-center rounded-lg border border-white/20 px-4 text-sm hover:bg-white/10"
          >
            {t('nav.login')}
          </Link>
          <a
            href="#apply"
            className="flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {t('nav.apply')}
          </a>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Menu"
            className="flex size-9 items-center justify-center rounded-lg border border-white/20"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label="Mobile" className="flex flex-col gap-1 border-t border-white/10 px-4 pb-5 pt-3 lg:hidden">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md px-2 py-2.5 text-sm hover:bg-white/10">
              {l.label}
            </a>
          ))}
          <a href={CONTACT_PHONE_HREF} className="rounded-md px-2 py-2.5 text-sm hover:bg-white/10">
            {CONTACT_PHONE_DISPLAY}
          </a>
          <div className="mt-2 flex gap-2">
            <Link href="/login" className="flex h-10 flex-1 items-center justify-center rounded-lg border border-white/20 text-sm">
              {t('nav.login')}
            </Link>
            <a
              href="#apply"
              onClick={() => setOpen(false)}
              className="flex h-10 flex-1 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
            >
              {t('nav.apply')}
            </a>
          </div>
        </nav>
      )}
    </header>
  )
}
