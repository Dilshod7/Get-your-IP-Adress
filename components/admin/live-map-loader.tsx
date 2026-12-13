'use client'

import dynamic from 'next/dynamic'

const LiveMap = dynamic(() => import('@/components/admin/live-map'), {
  ssr: false,
  loading: () => <div className="h-[calc(100svh-9rem)] min-h-[520px] animate-pulse rounded-xl bg-muted" />,
})

export function LiveMapLoader() {
  return <LiveMap />
}
