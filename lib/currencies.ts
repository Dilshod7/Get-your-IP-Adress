export const CURRENCIES = ['USD', 'EUR', 'UZS', 'RUB', 'KZT', 'CNY', 'TRY', 'AED'] as const
export type Currency = (typeof CURRENCIES)[number]
