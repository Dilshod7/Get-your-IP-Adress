'use client'

import { useActionState } from 'react'
import { Link2, Send } from 'lucide-react'
import { connectTelegramWebhook, sendChannelTest } from '@/app/admin/actions/settings'
import { Notice, SubmitButton } from '@/components/admin/form-bits'
import type { ActionState } from '@/lib/action-utils'

export function TelegramSettings() {
  const [hookState, hookAction] = useActionState<ActionState, FormData>(() => connectTelegramWebhook(), {})
  const [testState, testAction] = useActionState<ActionState, FormData>(() => sendChannelTest(), {})
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <form action={hookAction}>
          <SubmitButton>
            <Link2 className="size-4" aria-hidden="true" />
            Botni ulash (webhook)
          </SubmitButton>
        </form>
        <form action={testAction}>
          <SubmitButton variant="outline">
            <Send className="size-4" aria-hidden="true" />
            Kanalga test xabar
          </SubmitButton>
        </form>
      </div>
      <Notice state={hookState} />
      <Notice state={testState} />
    </div>
  )
}
