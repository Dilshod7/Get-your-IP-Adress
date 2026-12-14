'use client'

import dynamic from 'next/dynamic'

const placeholder = () => <div className="h-[420px] animate-pulse rounded-xl bg-muted sm:h-[520px]" aria-hidden="true" />

export const DriverMap = dynamic(() => import('./driver-map').then((m) => m.DriverMap), { ssr: false, loading: placeholder })
export const CompanyTracker = dynamic(() => import('./company-tracker').then((m) => m.CompanyTracker), { ssr: false, loading: placeholder })
