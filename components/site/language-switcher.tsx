'use client'

import { useMemo, useRef, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Globe, Loader2, Search } from 'lucide-react'
import { LANGUAGES, findLanguage } from '@/lib/i18n/languages'
import { useLang, useT } from '@/components/i18n-provider'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const router = useRouter()
  const t = useT()
  const current = useLang()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return LANGUAGES
    return LANGUAGES.filter((l) => l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code === q)
  }, [query])

  async function choose(code: string) {
    if (code === current) return setOpen(false)
    setError('')
    setPending(code)
    try {
      const res = await fetch('/api/language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: code }),
      })
      if (!res.ok) throw new Error('failed')
      setOpen(false)
      router.refresh()
    } catch {
      setError('Translation is unavailable right now. Please try again.')
    } finally {
      setPending(null)
    }
  }

  const label = findLanguage(current)?.native ?? current

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('nav.language')}
        className={cn(
          'flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-colors',
          tone === 'dark'
            ? 'border-white/20 text-white hover:bg-white/10'
            : 'border-border text-foreground hover:bg-accent',
        )}
      >
        <Globe className="size-4" aria-hidden="true" />
        <span className="max-w-24 truncate">{label}</span>
      </button>
      {open && (
        <div className="absolute end-0 top-11 z-50 w-72 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl">
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 text-muted-foreground" aria-hidden="true" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('nav.searchLanguage')}
              aria-label={t('nav.searchLanguage')}
              className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          {pending && (
            <p className="flex items-center gap-2 bg-muted px-3 py-2 text-xs text-muted-foreground" role="status">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Translating the site… this can take up to a minute the first time.
            </p>
          )}
          {error && <p className="bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <ul role="listbox" className="max-h-72 overflow-y-auto p-1">
            {filtered.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l.code === current}
                  disabled={Boolean(pending)}
                  onClick={() => choose(l.code)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-start text-sm hover:bg-accent disabled:opacity-60"
                >
                  <span>
                    {l.native} <span className="text-xs text-muted-foreground">· {l.name}</span>
                  </span>
                  {pending === l.code ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : l.code === current ? (
                    <Check className="size-4 text-primary" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">No match</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
