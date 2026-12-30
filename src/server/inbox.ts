import { and, asc, desc, eq, gt, isNull, lt, ne, or, sql } from 'drizzle-orm'
import type { Brain } from '@/core/brain'
import { HANDOFF } from '@/core/safety'
import { sell } from '@/core/seller'
import type { Attention, Country, Pharmacy, Product } from '@/core/types'
import type { Db } from '@/db'
import { channel, conversation, message, order, pharmacy, usage } from '@/db/schema'
import type { Outgoing } from '@/whatsapp/graph'
import type { Event } from '@/whatsapp/webhook'
import { databaseShop, isActive, toPharmacy } from './shop'

/** Everything that touches the outside world, so tests can replace it. */
export interface Outside {
  db: Db
  appUrl: string
  brain(pharmacy: Pharmacy, seen: Product[]): Brain | null
  /** Returns the id Meta gave to the message. */
  send(line: typeof channel.$inferSelect, to: string, message: Outgoing): Promise<string>
  wait(ms: number): Promise<void>
}

const DAY = 24 * 60 * 60 * 1000
/** People write in pieces: "oi" / "tem protetor?" / "pra pele oleosa". */
const PAUSE = 3500
const LOCK = 90_000

const TEXTS: Record<Country, { media: string; button: string }> = {
  br: { media: 'Por aqui eu só consigo ler texto. Pode me escrever? Se preferir, uma pessoa da farmácia vê a sua mensagem e responde.', button: 'Confirmar pedido' },
  it: { media: 'Qui riesco a leggere solo il testo. Me lo scrivi? Altrimenti una persona della farmacia guarda il messaggio e ti risponde.', button: 'Conferma ordine' },
}

/** Saves what arrived. Returns the conversations waiting for an answer. */
export async function receive(db: Db, events: Event[]): Promise<string[]> {
  const waiting = new Set<string>()
  for (const event of events) {
    if (event.type === 'status') {
      // Statuses can arrive out of order: "read" never goes back to "delivered".
      const before = { sent: [], delivered: ['sent'], read: ['sent', 'delivered'], failed: ['sent'] }[event.status]
      if (before.length) await db.update(message).set({ status: event.status }).where(and(eq(message.waId, event.id), sql`${message.status} in ${before}`))
      continue
    }
    if (event.type === 'disconnected') {
      await db.update(channel).set({ status: 'off', offReason: event.reason }).where(eq(channel.wabaId, event.wabaId))
      continue
    }
    const [line] = await db.select().from(channel).where(eq(channel.phoneNumberId, event.phoneNumberId))
    if (!line) continue
    const now = new Date()
    const customer = event.type === 'message'
    const [talk] = await db.insert(conversation)
      .values({ pharmacyId: line.pharmacyId, waId: event.waId, name: customer ? event.name : '', lastCustomerAt: customer ? now : null })
      .onConflictDoUpdate({ target: [conversation.pharmacyId, conversation.waId], set: { lastMessageAt: now, ...(customer ? { lastCustomerAt: now, ...(event.name ? { name: event.name } : {}) } : {}) } })
      .returning()
    const saved = await db.insert(message)
      .values({ conversationId: talk!.id, author: customer ? 'customer' : 'person', text: event.text ?? '[mídia]', waId: event.id, status: customer ? 'received' : 'sent' })
      .onConflictDoNothing().returning({ id: message.id })
    if (!saved.length) continue // Delivered twice.
    if (!customer) {
      // Somebody at the pharmacy took over on the phone: the assistant steps back.
      await db.update(conversation).set({ mode: 'person', attention: null, attentionNote: null }).where(eq(conversation.id, talk!.id))
    } else if (talk!.optedOut) {
      // Writing again means they want to talk.
      await db.update(conversation).set({ optedOut: false }).where(eq(conversation.id, talk!.id))
    }
    if (customer) waiting.add(talk!.id)
  }
  return [...waiting]
}

/** Answers one conversation. Safe to call many times: only one call at a time does the work. */
export async function answer(outside: Outside, conversationId: string): Promise<void> {
  const { db } = outside
  await outside.wait(PAUSE)
  for (let round = 0; round < 3; round++) {
    const now = new Date()
    const [talk] = await db.update(conversation).set({ answeringUntil: new Date(now.getTime() + LOCK) })
      .where(and(eq(conversation.id, conversationId), or(isNull(conversation.answeringUntil), lt(conversation.answeringUntil, now)))).returning()
    if (!talk) return
    let answered = false
    try {
      answered = await answerOnce(outside, talk)
    } finally {
      await db.update(conversation).set({ answeringUntil: null }).where(eq(conversation.id, conversationId))
    }
    if (!answered) return
    // Something may have arrived while the answer was being written.
    const [last] = await db.select({ author: message.author }).from(message).where(eq(message.conversationId, conversationId)).orderBy(desc(message.createdAt)).limit(1)
    if (last?.author !== 'customer') return
  }
}

async function answerOnce(outside: Outside, talk: typeof conversation.$inferSelect): Promise<boolean> {
  const { db } = outside
  const [found] = await db.select().from(pharmacy).innerJoin(channel, eq(channel.pharmacyId, pharmacy.id)).where(eq(pharmacy.id, talk.pharmacyId))
  if (!found || found.channel.status !== 'on' || talk.mode !== 'ai' || !found.pharmacy.aiOn) return false
  const details = found.pharmacy

  const history = (await db.select().from(message).where(and(eq(message.conversationId, talk.id), ne(message.status, 'failed'))).orderBy(desc(message.createdAt)).limit(30)).reverse()
  const last = history.at(-1)
  if (last?.author !== 'customer') return false
  // The free window: after 24 hours only paid templates are allowed.
  if (Date.now() - last.createdAt.getTime() > DAY) return false

  const flag = (attention: Attention, note = '') => db.update(conversation).set({ attention, attentionNote: note.slice(0, 300) || null }).where(eq(conversation.id, talk.id))
  if (!isActive(details)) { await flag('failed', 'plan'); return false }
  if (last.text === '[mídia]') {
    await flag('media')
    return deliver(outside, talk, found.channel, { text: TEXTS[details.country].media })
  }

  const shop = databaseShop(db, details.id, outside.appUrl, talk.id)
  const brain = outside.brain(toPharmacy(details), await shop.byIds(talk.seen))
  if (!brain) { await flag('failed', 'ai'); return false }

  let result
  try {
    result = await sell({ pharmacy: toPharmacy(details), shop, brain, seen: talk.seen, turns: history.map(({ author, text }) => ({ role: author === 'customer' ? 'customer' : 'shop', text })) })
  } catch (error) {
    console.error('assistant failed', { conversation: talk.id, error: error instanceof Error ? error.name : 'unknown' })
    await flag('failed', 'ai')
    return deliver(outside, talk, found.channel, { text: HANDOFF[details.country] })
  }

  if (result.source === 'ai') {
    const month = new Date().toISOString().slice(0, 7)
    const { input, output } = result.usage
    await db.insert(usage).values({ pharmacyId: details.id, month, replies: 1, inputTokens: input, outputTokens: output })
      .onConflictDoUpdate({ target: [usage.pharmacyId, usage.month], set: { replies: sql`${usage.replies} + 1`, inputTokens: sql`${usage.inputTokens} + ${input}`, outputTokens: sql`${usage.outputTokens} + ${output}` } })
  }
  const person = result.attention === 'crisis' || result.attention === 'emergency' || result.attention === 'asked' || result.attention === 'unsure'
  await db.update(conversation).set({
    seen: result.seen,
    ...(result.attention ? { attention: result.attention, attentionNote: last.text.slice(0, 300), ...(person ? { mode: 'person' as const } : {}) } : {}),
    ...(result.source === 'rules' && !result.attention ? { optedOut: true } : {}),
  }).where(eq(conversation.id, talk.id))
  return deliver(outside, talk, found.channel, {
    text: result.text,
    ...(result.order ? { button: { label: TEXTS[details.country].button, url: result.order.url } } : {}),
  }, person)
}

/** Sends, unless a person answered meanwhile. */
async function deliver(outside: Outside, talk: typeof conversation.$inferSelect, line: typeof channel.$inferSelect, outgoing: Outgoing, handover = false): Promise<boolean> {
  const { db } = outside
  const [newer] = await db.select({ id: message.id }).from(message).where(and(eq(message.conversationId, talk.id), eq(message.author, 'person'), gt(message.createdAt, talk.lastCustomerAt ?? new Date(0)))).limit(1)
  if (newer) return false
  const token = outgoing.button?.url.split('/').at(-1)
  const [linked] = token ? await db.select({ id: order.id }).from(order).where(eq(order.token, token)) : []
  try {
    const waId = await outside.send(line, talk.waId, outgoing)
    // createdAt comes from here so the order on screen is the order of sending.
    await db.insert(message).values({ conversationId: talk.id, author: 'ai', text: outgoing.text, waId, status: 'sent', orderId: linked?.id })
    await db.update(conversation).set({ lastMessageAt: new Date() }).where(eq(conversation.id, talk.id))
    return !handover
  } catch (error) {
    console.error('send failed', { conversation: talk.id, code: (error as { code?: unknown }).code ?? null })
    await db.insert(message).values({ conversationId: talk.id, author: 'ai', text: outgoing.text, status: 'failed', orderId: linked?.id })
    await db.update(conversation).set({ attention: 'failed', attentionNote: 'send' }).where(eq(conversation.id, talk.id))
    return false
  }
}

/** Who is in danger comes first, then who needs a person, then the most recent. */
const urgency = sql`case when ${conversation.attention} in ('crisis', 'emergency') then 0 when ${conversation.attention} is not null then 1 else 2 end`

/** Messages left without an answer because the server stopped halfway. */
export async function forgotten(db: Db): Promise<string[]> {
  const rows = await db.execute(sql`
    select c.id from ${conversation} c
    where c.mode = 'ai' and c.attention is distinct from 'failed' and c.last_customer_at between now() - interval '20 hours' and now() - interval '3 minutes'
      and (select m.author from ${message} m where m.conversation_id = c.id order by m.created_at desc limit 1) = 'customer'
    limit 20`)
  const list = (Array.isArray(rows) ? rows : (rows as { rows: { id: string }[] }).rows) as { id: string }[]
  return list.map(({ id }) => id)
}

/** Conversations are kept only as long as they are useful. Orders stay, without the link to the chat. */
export const forgetOld = (db: Db, days = 90) => db.delete(conversation).where(lt(conversation.lastMessageAt, new Date(Date.now() - days * DAY)))

export const openConversations = (db: Db, pharmacyId: string) =>
  db.select().from(conversation).where(eq(conversation.pharmacyId, pharmacyId)).orderBy(urgency, desc(conversation.lastMessageAt)).limit(100)

export const messagesOf = (db: Db, conversationId: string) =>
  db.select().from(message).where(eq(message.conversationId, conversationId)).orderBy(asc(message.createdAt)).limit(300)
