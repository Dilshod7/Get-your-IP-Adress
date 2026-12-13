import Link from 'next/link'
import { Logo } from '@/components/logo'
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
        <div className="flex items-center gap-6 text-sm text-white/65">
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
