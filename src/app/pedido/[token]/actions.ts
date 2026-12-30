'use server'
import { revalidatePath } from 'next/cache'
import { db } from '@/db'
import { copy } from '@/i18n'
import { confirmOrder, orderForm, publicOrder } from '@/server/orders'
import type { Result } from '@/app/painel/actions'

export async function confirm(_: Result, form: FormData): Promise<Result> {
  const token = String(form.get('token') ?? '')
  const database = await db()
  const found = await publicOrder(database, token)
  const t = copy[found?.pharmacy.country ?? 'br'].order.page
  const parsed = orderForm.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { ok: false, message: t.wrong }
  const result = await confirmOrder(database, token, parsed.data)
  if (result === 'stock') return { ok: false, message: t.stock }
  if (result === 'delivery') return { ok: false, message: t.noDelivery }
  // Confirmed now or before: the page shows where the order is.
  revalidatePath(`/pedido/${token}`)
  return { ok: true }
}
