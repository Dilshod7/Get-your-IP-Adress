'use client'

import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function FinanceChart({ data, currency }: { data: { day: string; income: number; expense: number }[]; currency: string }) {
  return (
    <div className="h-72 w-full" role="img" aria-label={`Kunlik kirim va chiqim, ${currency}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="inc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="oklch(0.62 0.15 155)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="oklch(0.62 0.15 155)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="oklch(0.64 0.19 40)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="oklch(0.64 0.19 40)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.88 0.012 240)" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
          <Tooltip formatter={(v) => `${Number(v ?? 0).toLocaleString('en-US')} ${currency}`} />
          <Legend />
          <Area type="monotone" dataKey="income" name="Kirim" stroke="oklch(0.62 0.15 155)" fill="url(#inc)" strokeWidth={2} />
          <Area type="monotone" dataKey="expense" name="Chiqim" stroke="oklch(0.64 0.19 40)" fill="url(#exp)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
