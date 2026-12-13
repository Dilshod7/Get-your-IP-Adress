'use client'

import { createContext, useContext, useMemo } from 'react'
import type { Dictionary, DictKey } from '@/lib/i18n/en'

type Ctx = { lang: string; dict: Dictionary }

const I18nContext = createContext<Ctx | null>(null)

export function I18nProvider({ lang, dict, children }: Ctx & { children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, dict }), [lang, dict])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useT() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useT must be used inside I18nProvider')
  return (key: DictKey) => ctx.dict[key]
}

export function useLang() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useLang must be used inside I18nProvider')
  return ctx.lang
}
