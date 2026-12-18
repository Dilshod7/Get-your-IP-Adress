import Link from 'next/link'
import { Camera, MessageCircle, Phone, Send } from 'lucide-react'
import { Logo } from '@/components/logo'
import {
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
  WHATSAPP_URL,
} from '@/lib/contact'
import { getDictionary } from '@/lib/i18n/server'

export async function SiteFooter() {
  const { dict: t } = await getDictionary()
  return (
    <footer className="bg-ink py-12 text-ink-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-8 px-4 sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-white/65">{t['footer.tagline']}</p>
        </div>
        <address className="flex flex-col gap-3 text-sm not-italic">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/50">{t['footer.contact']}</p>
          <a href={CONTACT_PHONE_HREF} className="inline-flex items-center gap-2 font-semibold hover:text-primary">
            <Phone className="size-4" aria-hidden="true" />
            {CONTACT_PHONE_DISPLAY}
          </a>
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 font-semibold hover:text-primary"
          >
            <Send className="size-4" aria-hidden="true" />
            {TELEGRAM_CHANNEL_HANDLE}
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 font-semibold hover:text-primary"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 font-semibold hover:text-primary"
          >
            <Camera className="size-4" aria-hidden="true" />
            {INSTAGRAM_HANDLE}
          </a>
        </address>
        <div className="flex items-center gap-6 self-end text-sm text-white/65">
          <Link href="/login" className="hover:text-white">
            {t['footer.panel']}
          </Link>
          <span>
            © {new Date().getFullYear()} WayGo Logistics. {t['footer.rights']}
          </span>
        </div>
      </div>
    </footer>
  )
}
