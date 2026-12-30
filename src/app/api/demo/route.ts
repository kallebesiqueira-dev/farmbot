import { z } from 'zod'
import { money } from '@/core/money'
import { memoryShop, SAMPLE_PHARMACY, SAMPLE_PRODUCTS } from '@/core/sample'
import { ScriptedBrain } from '@/core/script'
import { sell } from '@/core/seller'
import { chatRequest, type ChatAnswer } from '@/server/chat'
import { tooMany } from '@/server/limit'

const request = chatRequest.extend({ country: z.enum(['br', 'it']) })

export async function POST(incoming: Request) {
  if (tooMany(`demo:${incoming.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'}`, 30)) return Response.json({ error: 'slow' }, { status: 429 })
  const parsed = request.safeParse(await incoming.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 })
  const { turns, seen, country } = parsed.data
  const pharmacy = SAMPLE_PHARMACY[country]
  const products = SAMPLE_PRODUCTS[country]
  const brain = new ScriptedBrain(pharmacy, seen.flatMap((id) => products.find((product) => product.id === id) ?? []))
  const result = await sell({ pharmacy, brain, turns, seen, shop: memoryShop(products, '#') })
  return Response.json({ text: result.text, seen: result.seen, attention: result.attention, order: result.order && { total: money(result.order.totalCents, country), lines: result.order.lines } } satisfies ChatAnswer)
}
