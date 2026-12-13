import { redirect } from 'next/navigation'
import { inArray, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { STAFF_ROLES } from '@/lib/rbac'
import { Logo } from '@/components/logo'
import { SetupForm } from '@/components/auth/setup-form'

export const metadata = { title: 'First-time setup' }
export const dynamic = 'force-dynamic'

export default async function SetupPage() {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(user)
    .where(inArray(user.role, [...STAFF_ROLES]))
  if ((row?.n ?? 0) > 0) redirect('/login')

  return (
    <main className="flex min-h-svh items-center justify-center bg-ink p-6 text-ink-foreground">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-card-foreground">
        <Logo />
        <h1 className="mt-6 text-xl font-semibold">Birinchi administratorni yaratish</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Bu sahifa faqat bir marta, hali birorta xodim akkaunti bo‘lmaganda ishlaydi. Xavfsizlik uchun loyiha sozlamalarida
          kiritgan <code className="rounded bg-muted px-1">BETTER_AUTH_SECRET</code> qiymatini “Sozlash kaliti” sifatida
          kiriting.
        </p>
        <SetupForm />
      </div>
    </main>
  )
}
