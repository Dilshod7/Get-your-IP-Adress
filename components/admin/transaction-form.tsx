'use client'

import { useActionState, useState } from 'react'
import { addTransaction } from '@/app/admin/actions/finance'
import { FormField, Notice, SubmitButton } from '@/components/admin/form-bits'
import { selectClass } from '@/components/admin/styles'
import { CURRENCIES } from '@/lib/currencies'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/finance'
import type { ActionState } from '@/lib/action-utils'

export function TransactionForm({ drivers }: { drivers: { id: string; name: string }[] }) {
  const [state, action] = useActionState<ActionState, FormData>(addTransaction, {})
  const [kind, setKind] = useState<'income' | 'expense'>('income')
  const categories = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <FormField name="kind" label="Turi">
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as 'income' | 'expense')} className={selectClass}>
            <option value="income">Kirim</option>
            <option value="expense">Chiqim</option>
          </select>
        </FormField>
        <FormField name="category" label="Toifa">
          <select name="category" key={kind} className={selectClass}>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField name="amount" label="Summa" type="number" step="0.01" min="0.01" required />
        <FormField name="currency" label="Valyuta">
          <select name="currency" defaultValue="USD" className={selectClass}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField name="driverUserId" label="Haydovchi (ixtiyoriy)">
          <select name="driverUserId" defaultValue="" className={selectClass}>
            <option value="">—</option>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField name="description" label="Izoh" />
      </div>
      <Notice state={state} />
      <SubmitButton>Yozuvni saqlash</SubmitButton>
    </form>
  )
}
