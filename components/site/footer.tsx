import Link from 'next/link'
import { MessageCircle, Phone, Send } from 'lucide-react'
import { Logo } from '@/components/logo'
import {
  CONTACT_PHONE_DISPLAY,
  CONTACT_TEL_URL,
  CONTACT_TELEGRAM_URL,
  CONTACT_WHATSAPP_URL,
} from '@/lib/contact'
import { getDictionary } from '@/lib/i18n/server'

export async function SiteFooter() {
  const { dict: t } = await getDictionary()
  return (
    <footer className="bg-ink py-12 text-ink-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-white/65">{t['footer.tagline']}</p>
        </div>
        <div className="flex flex-col gap-4 text-sm text-white/65 sm:items-end">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <li>
              <a href={CONTACT_TEL_URL} className="inline-flex items-center gap-2 hover:text-white">
                <Phone className="size-4" aria-hidden="true" />
                {CONTACT_PHONE_DISPLAY}
              </a>
            </li>
            <li>
              <a
                href={CONTACT_TELEGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <Send className="size-4" aria-hidden="true" />
                Telegram
              </a>
            </li>
            <li>
              <a
                href={CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                WhatsApp
              </a>
            </li>
          </ul>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-white">
              {t['footer.panel']}
            </Link>
            <span>
              © {new Date().getFullYear()} WayGo Logistics. {t['footer.rights']}
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
