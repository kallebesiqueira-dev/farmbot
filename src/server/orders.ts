import { and, desc, eq, gte, inArray, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Db } from '@/db'
import { conversation, order, orderItem, pharmacy, product, type OrderStatus } from '@/db/schema'

export const PAY = ['pix', 'card', 'cash'] as const
export const orderForm = z.object({
  how: z.enum(['pickup', 'delivery']), customerName: z.string().trim().min(2).max(80), address: z.string().trim().max(200).default(''),
  pay: z.enum(PAY), note: z.string().trim().max(300).default(''), adult: z.literal('on'),
}).refine(({ how, address }) => how === 'pickup' || address.length >= 8, { path: ['address'], message: 'address' })

const OPEN_FOR = 48 * 60 * 60 * 1000

export async function publicOrder(db: Db, token: string) {
  const [found] = await db.select({ order, pharmacy }).from(order).innerJoin(pharmacy, eq(pharmacy.id, order.pharmacyId)).where(eq(order.token, token))
  if (!found) return null
  const items = await db.select().from(orderItem).where(eq(orderItem.orderId, found.order.id))
  return { ...found, items, expired: found.order.status === 'draft' && Date.now() - found.order.createdAt.getTime() > OPEN_FOR }
}

export type ConfirmResult = 'ok' | 'gone' | 'stock' | 'delivery'

/** The customer confirmed. Stock is set aside here, all or nothing. */
export async function confirmOrder(db: Db, token: string, form: z.infer<typeof orderForm>): Promise<ConfirmResult> {
  const found = await publicOrder(db, token)
  if (!found || found.expired) return 'gone'
  if (form.how === 'delivery' && found.pharmacy.deliveryFeeCents === null) return 'delivery'
  try {
    return await db.transaction(async (tx) => {
      const { adult: _adult, ...details } = form
      const changed = await tx.update(order)
        .set({ ...details, address: form.how === 'delivery' ? form.address : null, status: 'new', confirmedAt: new Date(), deliveryFeeCents: form.how === 'delivery' ? found.pharmacy.deliveryFeeCents! : 0 })
        .where(and(eq(order.id, found.order.id), eq(order.status, 'draft'))).returning({ id: order.id })
      if (!changed.length) return 'gone'
      for (const item of [...found.items].sort((a, b) => a.productId.localeCompare(b.productId))) {
        const taken = await tx.update(product).set({ stock: sql`${product.stock} - ${item.quantity}` })
          .where(and(eq(product.id, item.productId), eq(product.pharmacyId, found.order.pharmacyId), eq(product.active, true), gte(product.stock, item.quantity))).returning({ id: product.id })
        if (!taken.length) throw new OutOfStock()
      }
      return 'ok'
    })
  } catch (error) {
    if (error instanceof OutOfStock) return 'stock'
    throw error
  }
}
class OutOfStock extends Error {}

const NEXT: Record<string, OrderStatus[]> = { new: ['accepted', 'refused'], accepted: ['done', 'refused'] }

/** The pharmacy moves the order on. A refused one gives the stock back. */
export async function moveOrder(db: Db, pharmacyId: string, orderId: string, to: OrderStatus): Promise<typeof order.$inferSelect | null> {
  const from = Object.keys(NEXT).filter((status) => NEXT[status]!.includes(to)) as OrderStatus[]
  if (!from.length) return null
  return db.transaction(async (tx) => {
    const [moved] = await tx.update(order).set({ status: to }).where(and(eq(order.id, orderId), eq(order.pharmacyId, pharmacyId), inArray(order.status, from))).returning()
    if (moved && to === 'refused') {
      for (const item of await tx.select().from(orderItem).where(eq(orderItem.orderId, orderId))) {
        await tx.update(product).set({ stock: sql`${product.stock} + ${item.quantity}` }).where(and(eq(product.id, item.productId), eq(product.pharmacyId, pharmacyId)))
      }
    }
    return moved ?? null
  })
}

export async function listOrders(db: Db, pharmacyId: string) {
  const rows = await db.select({ order, waId: conversation.waId }).from(order).leftJoin(conversation, eq(conversation.id, order.conversationId))
    .where(and(eq(order.pharmacyId, pharmacyId), ne(order.status, 'draft'))).orderBy(desc(order.confirmedAt)).limit(100)
  const items = rows.length ? await db.select().from(orderItem).where(inArray(orderItem.orderId, rows.map((row) => row.order.id))) : []
  return rows.map((row) => ({ ...row.order, waId: row.waId, items: items.filter((item) => item.orderId === row.order.id) }))
}
