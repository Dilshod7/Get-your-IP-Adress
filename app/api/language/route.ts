import { NextResponse } from 'next/server'
import { ensureTranslation } from '@/lib/i18n/server'
import { findLanguage } from '@/lib/i18n/languages'

export const maxDuration = 120

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { lang?: unknown } | null
  const code = typeof body?.lang === 'string' ? body.lang : ''
  if (!findLanguage(code)) {
    return NextResponse.json({ error: 'Unsupported language' }, { status: 400 })
  }
  try {
    await ensureTranslation(code)
  } catch (err) {
    console.error('[i18n] translation failed', err)
    return NextResponse.json({ error: 'Translation unavailable' }, { status: 502 })
  }
  const res = NextResponse.json({ ok: true })
  res.cookies.set('lang', code, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    // The v0 preview is a cross-site iframe, which only keeps SameSite=None cookies.
    sameSite: process.env.NODE_ENV === 'development' ? 'none' : 'lax',
    secure: true,
  })
  return res
}
