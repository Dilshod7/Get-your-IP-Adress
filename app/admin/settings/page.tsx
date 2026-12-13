import { requireStaff } from '@/lib/session'
import { telegramConfigured, tg } from '@/lib/telegram'
import { TelegramSettings } from '@/components/admin/telegram-settings'
import { Chip, PageHeader, Panel } from '@/components/admin/ui'

type BotInfo = { username: string; first_name: string }
type WebhookInfo = { url: string; pending_update_count: number; last_error_message?: string }

export default async function SettingsPage() {
  await requireStaff('settings')
  const configured = telegramConfigured()
  const [bot, hook] = configured
    ? await Promise.all([tg<BotInfo>('getMe', {}), tg<WebhookInfo>('getWebhookInfo', {})])
    : [null, null]
  const channel = process.env.TELEGRAM_CHANNEL_ID ?? null

  return (
    <>
      <PageHeader title="Sozlamalar" description="Telegram kanal va haydovchilar boti integratsiyasi." />
      <Panel title="Telegram integratsiyasi">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Bot</dt>
            <dd className="mt-1">{bot ? <Chip tone="good">@{bot.username}</Chip> : <Chip tone="bad">Ulanmagan</Chip>}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Kanal</dt>
            <dd className="mt-1">{channel ? <Chip tone="good">{channel}</Chip> : <Chip tone="bad">Sozlanmagan</Chip>}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Webhook</dt>
            <dd className="mt-1">{hook?.url ? <Chip tone="good">Faol</Chip> : <Chip tone="warn">Ulanmagan</Chip>}</dd>
          </div>
        </dl>
        {hook?.url && <p className="mt-3 break-all text-xs text-muted-foreground">{hook.url}</p>}
        {hook?.last_error_message && <p className="mt-2 text-xs text-destructive">Oxirgi xato: {hook.last_error_message}</p>}
        <div className="mt-5">
          <TelegramSettings />
        </div>
      </Panel>

      <Panel title="Haydovchilar uchun bot buyruqlari" className="mt-6">
        <ul className="space-y-2 text-sm">
          <li>
            <code className="rounded bg-muted px-1.5 py-0.5">Shahar nomi</code> yoki joylashuv yuborish — yaqin atrofdagi ochiq yuklar ro‘yxati.
          </li>
          <li>
            <code className="rounded bg-muted px-1.5 py-0.5">/link KOD</code> — kabinetdagi kod bilan akkauntni ulash.
          </li>
          <li>
            <code className="rounded bg-muted px-1.5 py-0.5">/kirim 500 reys</code>, <code className="rounded bg-muted px-1.5 py-0.5">/chiqim 80 yoqilg‘i</code> — kirim-chiqim yozish.
          </li>
          <li>
            <code className="rounded bg-muted px-1.5 py-0.5">/bugun</code>, <code className="rounded bg-muted px-1.5 py-0.5">/hafta</code>, <code className="rounded bg-muted px-1.5 py-0.5">/oy</code> — hisobotlar.
          </li>
          <li>
            <code className="rounded bg-muted px-1.5 py-0.5">/yordam nosozlik matni</code> — dispetcher paneliga so‘rov.
          </li>
          <li>Telegramning “Jonli joylashuv” (Live Location) funksiyasi mashina joylashuvini xaritada avtomatik yangilaydi.</li>
        </ul>
      </Panel>
    </>
  )
}
