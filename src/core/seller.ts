import { z } from 'zod'
import type { Brain } from './brain'
import { unsupported } from './guard'
import { money } from './money'
import { canSuggest, stance } from './policy'
import { systemPrompt } from './prompt'
import { HANDOFF, safetyRule } from './safety'
import type { OrderLink, Pharmacy, Product, SellerResult, Shop, Turn } from './types'

const MAX_STEPS = 6
const MAX_TURNS = 24
const MAX_QUANTITY = 10

const searchInput = z.object({ query: z.string().trim().min(1).max(120) })
const orderInput = z.object({ items: z.array(z.object({ product_id: z.string(), quantity: z.number().int().min(1).max(MAX_QUANTITY) })).min(1).max(20) })

interface Request {
  pharmacy: Pharmacy
  shop: Shop
  brain: Brain
  /** Oldest first. The last one is from the customer. */
  turns: Turn[]
  /** Products already shown in this conversation. */
  seen: string[]
}

/** What the AI reads about a product. It never gets the price of something it can't sell. */
function describe(product: Product, pharmacy: Pharmacy): object {
  const allowed = stance(product.kind, pharmacy.country)
  if (allowed === 'pharmacist') return { id: product.id, name: product.name, stance: allowed, note: 'Do not offer it. Call ask_pharmacist.' }
  return {
    id: product.id, name: product.name, brand: product.brand, stance: allowed,
    price: money(product.priceCents, pharmacy.country),
    stock: product.stock === 0 ? 'sold out: do not sell' : product.stock <= 3 ? `only ${product.stock}` : 'available',
    description: product.description, benefits: product.benefits, how_to_use: product.howToUse, warnings: product.warnings,
    ...(allowed === 'sell' && product.pitch ? { sales_notes: product.pitch } : {}),
    may_be_suggested: canSuggest(product.kind, pharmacy.country),
  }
}

export async function sell({ pharmacy, shop, brain, turns, seen }: Request): Promise<SellerResult> {
  const result: SellerResult = { text: '', order: null, attention: null, seen: [...seen], source: 'ai', usage: { input: 0, output: 0 } }
  const last = turns.at(-1)
  if (last?.role !== 'customer') throw new Error('The last message must be from the customer')

  const rule = safetyRule(last.text, pharmacy.country)
  if (rule) return { ...result, text: rule.text, source: 'rules', attention: rule.kind === 'stop' ? null : rule.kind }

  const known = new Map((await shop.byIds(seen)).map((product) => [product.id, product]))
  let order: OrderLink | null = null
  let corrected = false

  const run = async (name: string, input: unknown): Promise<object> => {
    if (name === 'search_products') {
      const parsed = searchInput.safeParse(input)
      if (!parsed.success) return { error: 'Send a few words to search.' }
      const found = await shop.search(parsed.data.query)
      for (const product of found) known.set(product.id, product)
      return found.length ? { products: found.map((product) => describe(product, pharmacy)) } : { products: [], note: 'Nothing found. Say so, and offer to ask the pharmacy.' }
    }
    if (name === 'create_order') {
      const parsed = orderInput.safeParse(input)
      if (!parsed.success) return { error: `Between 1 and ${MAX_QUANTITY} of each product.` }
      const items = parsed.data.items.map((item) => ({ productId: item.product_id, quantity: item.quantity }))
      const products = new Map((await shop.byIds(items.map((item) => item.productId))).map((product) => [product.id, product]))
      for (const { productId, quantity } of items) {
        const product = products.get(productId)
        if (!product) return { error: `Unknown product ${productId}. Use the ids from search_products.` }
        if (stance(product.kind, pharmacy.country) === 'pharmacist') return { error: `${product.name} can't be ordered here. Call ask_pharmacist.` }
        if (product.stock < quantity) return { error: `Only ${product.stock} of ${product.name} in stock.` }
        known.set(product.id, product)
      }
      order = await shop.createOrder(items)
      return { ok: true, total: money(order.totalCents, pharmacy.country), note: 'A button with the order goes with your next message. Do not write a link.' }
    }
    if (name === 'ask_pharmacist') {
      result.attention = 'pharmacist'
      return { ok: true, note: 'A person was called.' }
    }
    return { error: 'Unknown tool.' }
  }

  const problems = (text: string): string[] => {
    const priced = [...known.values()].filter((product) => stance(product.kind, pharmacy.country) !== 'pharmacist')
    return unsupported(text, {
      amounts: [
        ...priced.flatMap((product) => Array.from({ length: MAX_QUANTITY }, (_, i) => product.priceCents * (i + 1))),
        ...(order ? [order.totalCents, ...order.lines.map((line) => line.totalCents)] : []),
        ...(pharmacy.deliveryFeeCents === null ? [] : [pharmacy.deliveryFeeCents, ...(order ? [order.totalCents + pharmacy.deliveryFeeCents] : [])]),
        ...amountsIn([pharmacy.delivery, pharmacy.offers, pharmacy.payment, ...pharmacy.answers.map((answer) => answer.reply)]),
      ],
      texts: [
        ...priced.map((product) => JSON.stringify([product.name, product.description, product.benefits, product.howToUse, product.warnings, product.pitch])),
        pharmacy.delivery, pharmacy.offers, pharmacy.hours, pharmacy.payment, ...pharmacy.answers.map((answer) => answer.reply),
        ...turns.filter((turn) => turn.role === 'customer').map((turn) => turn.text),
      ],
    })
  }

  let step = await brain.start(systemPrompt(pharmacy), toMessages(turns))
  for (let i = 0; ; i++) {
    result.usage.input += step.usage.input
    result.usage.output += step.usage.output
    if (step.calls.length) {
      if (i >= MAX_STEPS) break
      const results = []
      for (const call of step.calls) results.push({ id: call.id, content: JSON.stringify(await run(call.name, call.input)) })
      step = await brain.results(results)
      continue
    }
    const wrong = step.text ? problems(step.text) : ['empty']
    if (!wrong.length) {
      return { ...result, text: step.text, order, seen: [...known.keys()].slice(-20) }
    }
    if (corrected || i >= MAX_STEPS) break
    corrected = true
    step = await brain.correct(step.text
      ? `[System check, not the customer] Your message was not sent. These are not in the data: ${wrong.join(', ')}. Write it again using only registered facts, without mentioning this check.`
      : '[System check, not the customer] Your message was empty. Write a short reply to the customer.')
  }

  // Better a person than a wrong price. An order already created is dropped with the message.
  return { ...result, text: HANDOFF[pharmacy.country], order: null, attention: 'unsure', seen: [...known.keys()].slice(-20) }
}

const amountsIn = (texts: string[]): number[] =>
  texts.flatMap((text) => [...text.matchAll(/\d[\d.,]*/g)].map((match) => Math.round(Number(match[0].replace(/[.,]+$/, '').replace(/\.(?=\d{3})/g, '').replace(',', '.')) * 100)))

/** The API wants the customer first and no two turns in a row from the same side. */
function toMessages(turns: Turn[]): { role: 'user' | 'assistant'; content: string }[] {
  const messages: { role: 'user' | 'assistant'; content: string }[] = []
  for (const { role, text } of turns.slice(-MAX_TURNS)) {
    const side = role === 'customer' ? 'user' : 'assistant'
    const previous = messages.at(-1)
    if (previous?.role === side) previous.content += `\n${text}`
    else if (messages.length || side === 'user') messages.push({ role: side, content: text })
  }
  return messages
}
