export const INCOME_CATEGORIES = ['Reys to‘lovi', 'Avans', 'Komissiya', 'Boshqa kirim']
export const EXPENSE_CATEGORIES = ['Yoqilg‘i', 'Yo‘l to‘lovi', 'Ta’mirlash', 'Maosh', 'Ovqat', 'Jarima', 'Sug‘urta', 'Ofis', 'Boshqa chiqim']

export type Range = 'day' | 'week' | 'month' | 'year' | 'all'

export const RANGE_LABELS: Record<Range, string> = {
  day: 'Bugun',
  week: 'Hafta',
  month: 'Oy',
  year: 'Yil',
  all: 'Hammasi',
}

export function rangeStart(range: Range): Date | null {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (range === 'day') return d
  if (range === 'week') {
    const day = (d.getDay() + 6) % 7
    d.setDate(d.getDate() - day)
    return d
  }
  if (range === 'month') return new Date(now.getFullYear(), now.getMonth(), 1)
  if (range === 'year') return new Date(now.getFullYear(), 0, 1)
  return null
}

export function parseRange(v: string | undefined): Range {
  return v === 'day' || v === 'week' || v === 'month' || v === 'year' || v === 'all' ? v : 'month'
}
