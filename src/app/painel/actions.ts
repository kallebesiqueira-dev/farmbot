'use server'
import { and, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { parseMoney } from '@/core/money'
import { SAMPLE_PRODUCTS } from '@/core/sample'
import { KINDS } from '@/core/types'
import { db } from '@/db'
import { channel, conversation, message, order, pharmacy, product, type OrderStatus } from '@/db/schema'
import { env, has } from '@/env'
import { copy } from '@/i18n'
import { currentUser, requirePharmacy } from '@/server/auth'
import { preparePitch } from '@/server/coach'
import { readProducts } from '@/server/import'
import { tooMany } from '@/server/limit'
import { moveOrder } from '@/server/orders'
import { claude, sendWhatsapp } from '@/server/outside'
import { isActive } from '@/server/shop'

export type Result = { ok: true; message?: string } | { ok: false; message: string } | null
const id = z.string().uuid()
const DAY = 86_400_000
const text = (max: number) => z.string().trim().max(max).default('')
const lines = (value: string, max: number) => value.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, max)
const refresh = () => revalidatePath('/painel', 'layout')

export async function start(_: Result, form: FormData): Promise<Result> {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const parsed = z.object({ name: z.string().trim().min(2).max(80), country: z.enum(['br', 'it']) }).safeParse(Object.fromEntries(form))
  if (!parsed.success) return { ok: false, message: 'Confira o nome da farmácia. / Controlla il nome della farmacia.' }
  await (await db()).insert(pharmacy).values({ ...parsed.data, ownerId: user.id, assistant: parsed.data.country === 'br' ? 'Bia' : 'Bea', trialEndsAt: new Date(Date.now() + 7 * DAY) }).onConflictDoNothing()
  redirect('/painel/ajustes')
}

/* Conversations */
export async function reply(_: Result, form: FormData): Promise<Result> {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const parsed = z.object({ id, text: z.string().trim().min(1).max(4000) }).safeParse(Object.fromEntries(form))
  if (!parsed.success) return { ok: false, message: t.error.invalid }
  const database = await db()
  const [talk] = await database.select().from(conversation).innerJoin(channel, eq(channel.pharmacyId, conversation.pharmacyId)).where(and(eq(conversation.id, parsed.data.id), eq(conversation.pharmacyId, row.id)))
  if (!talk || talk.channel.status !== 'on') return { ok: false, message: t.error.offline }
  if (!talk.conversation.lastCustomerAt || Date.now() - talk.conversation.lastCustomerAt.getTime() > DAY) return { ok: false, message: t.error.window }
  // The person takes over first, so the assistant doesn't answer at the same time.
  await database.update(conversation).set({ mode: 'person', attention: null, attentionNote: null }).where(eq(conversation.id, talk.conversation.id))
  try {
    const waId = await sendWhatsapp(talk.channel, talk.conversation.waId, { text: parsed.data.text })
    await database.insert(message).values({ conversationId: talk.conversation.id, author: 'person', text: parsed.data.text, waId, status: 'sent' }).onConflictDoNothing()
    await database.update(conversation).set({ lastMessageAt: new Date() }).where(eq(conversation.id, talk.conversation.id))
  } catch { return { ok: false, message: t.error.send } }
  refresh()
  return { ok: true }
}

export async function setMode(form: FormData): Promise<void> {
  const row = await requirePharmacy()
  const parsed = z.object({ id, mode: z.enum(['ai', 'person']) }).parse(Object.fromEntries(form))
  await (await db()).update(conversation).set({ mode: parsed.mode, attention: null, attentionNote: null }).where(and(eq(conversation.id, parsed.id), eq(conversation.pharmacyId, row.id)))
  refresh()
}

/* Orders */
export async function setOrder(form: FormData): Promise<void> {
  const row = await requirePharmacy()
  const parsed = z.object({ id, to: z.enum(['accepted', 'done', 'refused']) }).parse(Object.fromEntries(form))
  const database = await db()
  const moved = await moveOrder(database, row.id, parsed.id, parsed.to as OrderStatus)
  if (moved?.conversationId && parsed.to !== 'done') await tell(moved, row)
  refresh()
}
async function tell(moved: typeof order.$inferSelect, row: typeof pharmacy.$inferSelect) {
  const database = await db()
  const [talk] = await database.select().from(conversation).innerJoin(channel, eq(channel.pharmacyId, conversation.pharmacyId)).where(eq(conversation.id, moved.conversationId!))
  if (!talk || talk.channel.status !== 'on' || talk.conversation.optedOut || Date.now() - (talk.conversation.lastCustomerAt?.getTime() ?? 0) > DAY) return
  const words = copy[row.country].order.news
  const body = moved.status === 'accepted' ? words[moved.how === 'delivery' ? 'delivery' : 'pickup'](moved.number) : words.refused(moved.number)
  try {
    const waId = await sendWhatsapp(talk.channel, talk.conversation.waId, { text: body })
    await database.insert(message).values({ conversationId: talk.conversation.id, author: 'ai', text: body, waId, status: 'sent' })
  } catch { await database.update(conversation).set({ attention: 'failed', attentionNote: 'send' }).where(eq(conversation.id, talk.conversation.id)) }
}

/* Products */
const productForm = z.object({
  id: id.optional(), name: z.string().trim().min(2).max(120), brand: text(60), kind: z.enum(KINDS), price: z.string(), stock: z.coerce.number().int().min(0).max(1_000_000),
  description: text(1000), benefits: text(600), howToUse: text(600), warnings: text(600), active: z.literal('on').optional(),
})
const repeated = (error: unknown) => /product_name/.test(`${(error as Error)?.message} ${((error as Error)?.cause as Error)?.message}`)

export async function saveProduct(_: Result, form: FormData): Promise<Result> {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const parsed = productForm.safeParse(Object.fromEntries([...form].filter(([, value]) => value !== '')))
  const priceCents = parsed.success ? parseMoney(parsed.data.price) : null
  if (!parsed.success || !priceCents || priceCents > 100_000_000) return { ok: false, message: t.error.product }
  const { id: productId, price: _price, benefits, active, ...rest } = parsed.data
  // The facts changed, so what the AI prepared from the old ones needs a new look.
  const values = { ...rest, priceCents, benefits: lines(benefits, 8), active: active === 'on', pitchApproved: false }
  try {
    const database = await db()
    if (productId) await database.update(product).set(values).where(and(eq(product.id, productId), eq(product.pharmacyId, row.id)))
    else await database.insert(product).values({ ...values, pharmacyId: row.id })
  } catch (error) {
    if (repeated(error)) return { ok: false, message: t.error.repeated }
    throw error
  }
  refresh()
  redirect('/painel/produtos')
}

export async function removeProduct(form: FormData): Promise<void> {
  const row = await requirePharmacy()
  await (await db()).delete(product).where(and(eq(product.id, id.parse(form.get('id'))), eq(product.pharmacyId, row.id)))
  refresh()
  redirect('/painel/produtos')
}

const save = async (pharmacyId: string, rows: Omit<typeof product.$inferInsert, 'pharmacyId'>[]) => {
  const database = await db()
  for (let i = 0; i < rows.length; i += 200) {
    await database.insert(product).values(rows.slice(i, i + 200).map((item) => ({ ...item, pharmacyId }))).onConflictDoUpdate({
      target: [product.pharmacyId, product.nameKey],
      // Price and stock come from the sheet; texts already improved by hand stay when the sheet has none.
      set: { priceCents: sql`excluded.price_cents`, stock: sql`excluded.stock`, kind: sql`excluded.kind`, active: true, description: sql`coalesce(nullif(excluded.description, ''), ${product.description})` },
    })
  }
}

export async function importProducts(_: Result, form: FormData): Promise<Result> {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const file = form.get('file')
  if (!(file instanceof File) || !file.size || file.size > 2_000_000) return { ok: false, message: t.error.file }
  const bytes = await file.arrayBuffer()
  // Excel in these countries often saves CSV in the old Windows encoding.
  let content: string
  try { content = new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { content = new TextDecoder('windows-1252').decode(bytes) }
  const result = readProducts(content)
  if (result.missing.length) return { ok: false, message: t.products.missing(result.missing.map((field) => t.products.columns[field]).join(', ')) }
  await save(row.id, result.products)
  refresh()
  const problems = result.problems.slice(0, 5).map((problem) => `${problem.line} (${t.products.columns[problem.reason]})`).join(', ')
  return { ok: result.products.length > 0, message: t.products.imported(result.products.length, result.problems.length, problems) }
}

export async function loadSamples(): Promise<void> {
  const row = await requirePharmacy()
  await save(row.id, SAMPLE_PRODUCTS[row.country].map(({ id: _id, ...item }) => ({ ...item, pitchApproved: Boolean(item.pitch) })))
  refresh()
}

export async function preparePitchFor(_: Result, form: FormData): Promise<Result> {
  const row = await requirePharmacy()
  const t = copy[row.country]
  if (!has.ai) return { ok: false, message: t.error.ai }
  if (!isActive(row)) return { ok: false, message: t.error.plan }
  if (tooMany(`pitch:${row.id}`, 15)) return { ok: false, message: t.error.slow }
  const database = await db()
  const mine = and(eq(product.id, id.parse(form.get('id'))), eq(product.pharmacyId, row.id))
  const [found] = await database.select().from(product).where(mine)
  if (!found) return { ok: false, message: t.error.invalid }
  const pitch = await preparePitch(claude(), env.ANTHROPIC_MODEL, found, row.country).catch(() => null)
  if (!pitch) return { ok: false, message: t.error.pitch }
  await database.update(product).set({ pitch, pitchApproved: false }).where(mine)
  refresh()
  return { ok: true }
}

export async function approvePitch(form: FormData): Promise<void> {
  const row = await requirePharmacy()
  await (await db()).update(product).set({ pitchApproved: form.get('approve') === 'yes' }).where(and(eq(product.id, id.parse(form.get('id'))), eq(product.pharmacyId, row.id)))
  refresh()
}

/* Settings */
const settings = z.object({
  name: z.string().trim().min(2).max(80), assistant: z.string().trim().min(2).max(30), address: text(200), hours: text(200), delivery: text(300), deliveryFee: text(20),
  payment: text(200), pharmacist: text(200), offers: text(500), aiOn: z.literal('on').optional(),
})
export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const questions = form.getAll('question').map(String)
  const replies = form.getAll('reply').map(String)
  const answers = questions.map((question, i) => ({ question: question.trim().slice(0, 200), reply: (replies[i] ?? '').trim().slice(0, 1000) })).filter(({ question, reply }) => question && reply).slice(0, 40)
  const parsed = settings.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { ok: false, message: t.error.invalid }
  const { deliveryFee, aiOn, ...rest } = parsed.data
  const deliveryFeeCents = deliveryFee ? parseMoney(deliveryFee) : null
  if (deliveryFee && deliveryFeeCents === null) return { ok: false, message: t.error.fee }
  await (await db()).update(pharmacy).set({ ...rest, answers, deliveryFeeCents, aiOn: aiOn === 'on' }).where(eq(pharmacy.id, row.id))
  refresh()
  return { ok: true, message: t.settings.saved }
}

export async function disconnect(): Promise<void> {
  const row = await requirePharmacy()
  // The row goes away with its token. Meta's side is closed by the pharmacy in the app.
  await (await db()).delete(channel).where(eq(channel.pharmacyId, row.id))
  refresh()
}
