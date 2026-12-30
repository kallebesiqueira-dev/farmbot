import { and, eq, inArray, max } from 'drizzle-orm'
import { orderLines, rank } from '@/core/sample'
import type { Pharmacy, Product, Shop } from '@/core/types'
import type { Db } from '@/db'
import { order, orderItem, pharmacy, product } from '@/db/schema'
import { randomToken } from './crypto'

export type PharmacyRow = typeof pharmacy.$inferSelect
type ProductRow = typeof product.$inferSelect

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (value: string) => UUID.test(value)

export const toPharmacy = (row: PharmacyRow): Pharmacy => row
export const toProduct = (row: ProductRow): Product => ({ ...row, pitch: row.pitchApproved ? row.pitch : null })

/** Products and orders of one pharmacy. Every query carries its id. */
export function databaseShop(db: Db, pharmacyId: string, appUrl: string, conversationId: string | null): Shop {
  const mine = and(eq(product.pharmacyId, pharmacyId), eq(product.active, true))
  return {
    search: async (query) => rank((await db.select().from(product).where(mine)).map(toProduct), query),
    byIds: async (ids) => {
      const valid = ids.filter(isUuid)
      return valid.length ? (await db.select().from(product).where(and(mine, inArray(product.id, valid)))).map(toProduct) : []
    },
    createOrder: async (items) => {
      // The same product twice becomes one line.
      const quantities = new Map<string, number>()
      for (const { productId, quantity } of items) quantities.set(productId, (quantities.get(productId) ?? 0) + quantity)
      const merged = [...quantities].map(([productId, quantity]) => ({ productId, quantity }))
      return db.transaction(async (tx) => {
        // One order at a time per pharmacy, so numbers never repeat.
        await tx.select({ id: pharmacy.id }).from(pharmacy).where(eq(pharmacy.id, pharmacyId)).for('update')
        const products = (await tx.select().from(product).where(and(mine, inArray(product.id, merged.map((item) => item.productId))))).map(toProduct)
        if (products.length !== merged.length) throw new Error('Product not found')
        const lines = orderLines(products, merged)
        const totalCents = lines.reduce((sum, line) => sum + line.totalCents, 0)
        const [last] = await tx.select({ number: max(order.number) }).from(order).where(eq(order.pharmacyId, pharmacyId))
        const token = randomToken()
        const [created] = await tx.insert(order).values({ pharmacyId, conversationId, number: (last?.number ?? 0) + 1, token, totalCents }).returning({ id: order.id })
        await tx.insert(orderItem).values(merged.map(({ productId, quantity }) => {
          const { name, priceCents } = products.find((item) => item.id === productId)!
          return { orderId: created!.id, productId, name, quantity, priceCents }
        }))
        return { url: `${appUrl}/pedido/${token}`, totalCents, lines }
      })
    },
  }
}

/** The assistant works during the trial and while the plan is paid. */
export const isActive = (row: Pick<PharmacyRow, 'trialEndsAt' | 'paidUntil'>, now = new Date()): boolean =>
  row.trialEndsAt > now || (row.paidUntil !== null && row.paidUntil > now)

export const daysLeft = (until: Date): number => Math.max(1, Math.ceil((until.getTime() - Date.now()) / 86_400_000))
/** Recent enough to show the hour instead of the day. */
export const isRecent = (date: Date): boolean => Date.now() - date.getTime() < 20 * 60 * 60 * 1000
