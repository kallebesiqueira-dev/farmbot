import { parseMoney } from './money'
import { normalise } from './text'

/**
 * Checks what the AI wrote before the customer sees it. Prices, discounts,
 * strengths and doses must be in what the pharmacy registered. An invented
 * price is a promise the pharmacy would have to keep.
 */
export interface Facts {
  /** Amounts the shop really charges, in cents. */
  amounts: number[]
  /** Everything the AI was allowed to read, and what the customer wrote. */
  texts: string[]
}

const PRICE = /(?:R\$|€)\s*(\d[\d.,]*)|(\d[\d.,]*)\s*(?:€|reais|euros?\b)/gi
const UNIT = /(\d+(?:[.,]\d+)?)\s?(%|mg\b|mcg\b|g\b|kg\b|ml\b|l\b|ui\b|fps\b|spf\b|gotas\b|gocce\b|comprimidos?\b|compresse\b|cápsulas?\b|capsule\b|horas?\b|ore\b|dias?\b|giorni\b|vezes\b|volte\b|anos\b|anni\b|meses\b|mesi\b)|\b(?:fps|spf)\s?(\d+)/gi

const tidy = (text: string) => text.replace(/[.,]+$/, '')

export function unsupported(reply: string, facts: Facts): string[] {
  const wrong: string[] = []
  for (const match of reply.matchAll(PRICE)) {
    const cents = parseMoney(tidy(match[1] ?? match[2] ?? ''))
    if (cents === null || !facts.amounts.includes(cents)) wrong.push(match[0].trim())
  }
  const known = ` ${facts.texts.map((text) => normalise(text.replace(/(\d)[.,](\d)/g, '$1x$2').replace(/%/g, ' pct ').replace(/(\d)([a-zA-Z])/g, '$1 $2'))).join(' ')} `
  for (const match of reply.matchAll(UNIT)) {
    const number = (match[1] ?? match[3] ?? '').replace(/[.,]/, 'x')
    const unit = match[2] ? normalise(match[2].replace('%', 'pct')) : ''
    // "2 horas" and "2 hora" are the same fact.
    const found = unit ? new RegExp(` ${number} ${unit.replace(/s$/, '')}s? `).test(known) : new RegExp(` (?:fps|spf) ${number} `).test(known)
    if (!found && !(unit && /^(fps|spf)$/.test(unit) && known.includes(` ${unit} ${number} `))) wrong.push(match[0].trim())
  }
  return [...new Set(wrong)]
}
