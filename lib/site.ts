/** Canonical public origin. Telegram does not follow redirects, so this must be the host that serves the app directly (www), not the apex that redirects to it. */
export const SITE_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.waygologistics.com').replace(/\/$/, '')

const extra = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean)

/** Origins allowed to submit auth requests in production: the custom domain (with and without www), the stable vercel.app alias and any extras from the environment. */
export const PRODUCTION_ORIGINS = Array.from(
  new Set([SITE_ORIGIN, SITE_ORIGIN.replace('://www.', '://'), 'https://waygo-logistics-platform.vercel.app', ...extra]),
)
