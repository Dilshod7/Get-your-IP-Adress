import 'server-only'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

export type StaffPerformance = {
  id: string
  name: string
  role: string
  status: string
  loadsAssigned: number
  appsReviewed: number
  ticketsResolved: number
  actions: number
}

export async function staffPerformance(): Promise<StaffPerformance[]> {
  const res = await db.execute(sql`
    select u.id, u.name, u.role, u.status,
      (select count(*)::int from loads l where l.assigned_by = u.id) as "loadsAssigned",
      (select count(*)::int from applications a where a.reviewed_by = u.id) as "appsReviewed",
      (select count(*)::int from support_tickets t where t.assigned_to = u.id and t.status = 'resolved') as "ticketsResolved",
      (select count(*)::int from activity_log g where g.actor_id = u.id) as actions
    from "user" u
    where u.role <> all (array['driver','company','pending'])
    order by actions desc, u.name asc
  `)
  return res.rows as StaffPerformance[]
}

export type DailyPoint = { day: string; income: number; expense: number }

export async function dailyFinance(currency: string, days = 30): Promise<DailyPoint[]> {
  const res = await db.execute(sql`
    select to_char(d.day, 'MM-DD') as day,
      coalesce(sum(t.amount) filter (where t.kind = 'income'), 0)::float as income,
      coalesce(sum(t.amount) filter (where t.kind = 'expense'), 0)::float as expense
    from generate_series(current_date - ${days - 1}::int, current_date, interval '1 day') as d(day)
    left join transactions t on t.occurred_at::date = d.day::date and t.currency = ${currency}
    group by d.day
    order by d.day
  `)
  return res.rows as DailyPoint[]
}

export async function totalsByCurrency(since: Date | null) {
  const res = await db.execute(sql`
    select currency,
      coalesce(sum(amount) filter (where kind = 'income'), 0)::float as income,
      coalesce(sum(amount) filter (where kind = 'expense'), 0)::float as expense
    from transactions
    where ${since ? sql`occurred_at >= ${since}` : sql`true`}
    group by currency
    order by sum(amount) desc
  `)
  return res.rows as { currency: string; income: number; expense: number }[]
}
