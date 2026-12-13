import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Manrope, Unbounded } from 'next/font/google'
import { I18nProvider } from '@/components/i18n-provider'
import { getDictionary } from '@/lib/i18n/server'
import './globals.css'

const manrope = Manrope({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-manrope' })
const unbounded = Unbounded({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-unbounded' })

export const metadata: Metadata = {
  title: {
    default: 'WayGo Logistics — Global freight, fleet & driver platform',
    template: '%s · WayGo Logistics',
  },
  description:
    'WayGo Logistics connects shippers, carriers and drivers worldwide with live satellite tracking, a real-time load board, Telegram bot for drivers and a full CRM control panel.',
  generator: 'v0.app',
  keywords: ['logistics', 'freight', 'trucking', 'load board', 'fleet tracking', 'WayGo'],
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#14233a',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { lang, dict, rtl } = await getDictionary()
  return (
    <html lang={lang} dir={rtl ? 'rtl' : 'ltr'} className={`${manrope.variable} ${unbounded.variable} bg-background`}>
      <body className="font-sans antialiased">
        <I18nProvider lang={lang} dict={dict}>
          {children}
        </I18nProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
