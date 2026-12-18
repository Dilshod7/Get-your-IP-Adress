import { useId } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-bg`} cx="0.3" cy="0.3" r="1">
        <stop offset="0" stopColor="#14A07F" />
        <stop offset="0.55" stopColor="#0B7A60" />
        <stop offset="1" stopColor="#065240" />
      </radialGradient>
      <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#BDF5DF" />
      </linearGradient>
      <linearGradient id={`${id}-gold`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#F0B429" />
        <stop offset="1" stopColor="#FFE08A" />
      </linearGradient>
    </defs>
  )
}

/** The G-ring globe with the W growth line and the arrow breaking out of the ring. Drawn around (200, 300). */
function Mark({ id }: { id: string }) {
  return (
    <g stroke={`url(#${id}-ring)`}>
      <g fill="none" strokeWidth="3" opacity="0.28">
        <ellipse cx="200" cy="300" rx="48" ry="98" />
        <path d="M104 300H296M118 250Q200 232 282 250M118 350Q200 368 282 350" />
      </g>
      <path d="M306.3 271.5A110 110 0 1 1 228.5 193.7" fill="none" strokeWidth="24" strokeLinecap="round" />
      <polyline points="130,255 160,345 195,285 228,345 286,226" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="300,195 303.5,238.7 263.9,219.7" fill={`url(#${id}-gold)`} stroke={`url(#${id}-gold)`} strokeWidth="8" strokeLinejoin="round" />
    </g>
  )
}

export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="70 170 260 260" role="img" aria-label="WayGo" className={cn('size-9', className)}>
      <Defs id={id} />
      <rect x="70" y="170" width="260" height="260" rx="56" fill={`url(#${id}-bg)`} />
      <Mark id={id} />
    </svg>
  )
}

/** Full lockup: mark, WAYGO wordmark and LOGISTICS line, on the brand emerald tile. Size it with a height class. */
export function Logo({ href = '/', className, label = 'WayGo Logistics' }: { href?: string | null; className?: string; label?: string }) {
  const id = useId().replace(/:/g, '')
  const svg = (
    <svg viewBox="80 150 850 300" role="img" aria-label={label} className={cn('h-11 w-auto', className)}>
      <Defs id={id} />
      <rect x="80" y="150" width="850" height="300" rx="34" fill={`url(#${id}-bg)`} />
      <g transform="translate(40,0)">
        <Mark id={id} />
        <text x="350" y="318" fill="#FFFFFF" fontSize="118" fontWeight="800" letterSpacing="3" style={{ fontFamily: "var(--font-montserrat), Montserrat, 'Segoe UI', Arial, sans-serif" }}>
          WAYGO
        </text>
        <text x="354" y="378" fill="#FFE08A" fontSize="38" fontWeight="600" letterSpacing="21" style={{ fontFamily: "var(--font-montserrat), Montserrat, 'Segoe UI', Arial, sans-serif" }}>
          LOGISTICS
        </text>
      </g>
    </svg>
  )
  if (href === null) return svg
  return (
    <Link href={href} aria-label={label} className="inline-flex shrink-0">
      {svg}
    </Link>
  )
}
