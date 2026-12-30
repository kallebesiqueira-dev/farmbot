import type { Country } from './types'

const format = {
  br: new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }),
  it: new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }),
}
export const money = (cents: number, country: Country): string => format[country].format(cents / 100).replace(/\u00a0/g, ' ')

/** "1.234,56", "12,9", "12.90" or "12" to cents. Null when it is not a price. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[^\d.,]/g, '')
  if (!/\d/.test(clean)) return null
  const decimal = /[.,](\d{1,2})$/.exec(clean)
  const whole = (decimal ? clean.slice(0, decimal.index) : clean).replace(/[.,]/g, '')
  const cents = Number(whole || 0) * 100 + (decimal ? Number(decimal[1]!.padEnd(2, '0')) : 0)
  return Number.isSafeInteger(cents) ? cents : null
}
