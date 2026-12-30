import { money } from '@/core/money'
import { memoryShop } from '@/core/sample'
import { sell } from '@/core/seller'
import { and, eq } from 'drizzle-orm'
import { db } from '@/db'
import { product } from '@/db/schema'
import { requirePharmacy } from '@/server/auth'
import { chatRequest, type ChatAnswer } from '@/server/chat'
import { tooMany } from '@/server/limit'
import { brainFor } from '@/server/outside'
import { isActive, toPharmacy, toProduct } from '@/server/shop'

export const maxDuration = 60

/** The real assistant with the real products, but nobody receives it and no order is created. */
export async function POST(incoming: Request) {
  const row = await requirePharmacy()
  if (!isActive(row)) return Response.json({ error: 'plan' }, { status: 402 })
  if (tooMany(`test:${row.id}`, 20)) return Response.json({ error: 'slow' }, { status: 429 })
  const parsed = chatRequest.safeParse(await incoming.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 })
  const products = (await (await db()).select().from(product).where(and(eq(product.pharmacyId, row.id), eq(product.active, true)))).map(toProduct)
  const shop = memoryShop(products, '#')
  const pharmacy = toPharmacy(row)
  const brain = brainFor(pharmacy, await shop.byIds(parsed.data.seen))
  if (!brain) return Response.json({ error: 'ai' }, { status: 503 })
  try {
    const result = await sell({ ...parsed.data, pharmacy, shop, brain })
    return Response.json({ text: result.text, seen: result.seen, attention: result.attention, order: result.order && { total: money(result.order.totalCents, row.country), lines: result.order.lines } } satisfies ChatAnswer)
  } catch (error) {
    console.error('test chat failed', error instanceof Error ? error.name : 'unknown')
    return Response.json({ error: 'ai' }, { status: 502 })
  }
}
