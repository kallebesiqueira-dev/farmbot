import { PGlite } from '@electric-sql/pglite'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { createHmac } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Brain } from '@/core/brain'
import { SAMPLE_PRODUCTS } from '@/core/sample'
import { ScriptedBrain } from '@/core/script'
import type { Db } from '@/db'
import * as schema from '@/db/schema'
import { seal, signedByMeta, unseal } from '@/server/crypto'
import { readProducts } from '@/server/import'
import { answer, forgetOld, forgotten, openConversations, receive, type Outside } from '@/server/inbox'
import { confirmOrder, moveOrder, orderForm, publicOrder } from '@/server/orders'
import { databaseShop, isActive } from '@/server/shop'
import { finishSignup } from '@/whatsapp/connect'
import { payload } from '@/whatsapp/graph'
import { readWebhook, type Event } from '@/whatsapp/webhook'

const { channel, conversation, message, order, pharmacy, product, user } = schema
let db: Db
let mine: string
let other: string
const tomorrow = () => new Date(Date.now() + 86_400_000)

async function open(name: string, phone: string) {
  await db.insert(user).values({ id: name, name, email: `${name}@x.test` })
  const [row] = await db.insert(pharmacy).values({ ownerId: name, name, country: 'br', assistant: 'Bia', delivery: 'Entrega no bairro', deliveryFeeCents: 500, trialEndsAt: tomorrow() }).returning()
  await db.insert(channel).values({ pharmacyId: row!.id, wabaId: `waba-${phone}`, phoneNumberId: phone, phone, token: 't' })
  await db.insert(product).values(SAMPLE_PRODUCTS.br.map(({ id: _id, ...rest }) => ({ ...rest, pharmacyId: row!.id, pitchApproved: true })))
  return row!.id
}
beforeEach(async () => {
  const local = drizzle(new PGlite(), { schema })
  await migrate(local, { migrationsFolder: './drizzle' })
  db = local as unknown as Db
  mine = await open('aurora', '111')
  other = await open('rival', '222')
})

const incoming = (text: string | null, id: string = crypto.randomUUID(), phoneNumberId = '111'): Event => ({ type: 'message', phoneNumberId, waId: '5575999990000', id, name: 'Ana', text })
function outside(extra: Partial<Outside> = {}) {
  const sent: { to: string; text: string; url?: string }[] = []
  const world: Outside = {
    db, appUrl: 'https://farmbot.test', wait: async () => {}, brain: (details, seen) => new ScriptedBrain(details, seen),
    send: async (_line, to, { text, button }) => { sent.push({ to, text, ...(button ? { url: button.url } : {}) }); return crypto.randomUUID() }, ...extra,
  }
  return { world, sent }
}
const say = async (world: Outside, text: string | null) => { for (const id of await receive(db, [incoming(text)])) await answer(world, id) }
const talk = async () => (await db.select().from(conversation))[0]!
const form = orderForm.parse({ how: 'delivery', customerName: 'Ana', address: 'Rua das Flores, 10', pay: 'pix', adult: 'on' })
const stockOf = async (name: string, owner = mine) => (await db.select().from(product).where(eq(product.pharmacyId, owner))).find((row) => row.name.includes(name))!.stock

describe('from the first message to the order', () => {
  it('sells, sends the button and the pharmacy accepts', async () => {
    const { world, sent } = outside()
    await say(world, 'preciso de um protetor para pele oleosa')
    expect(sent[0]!.text).toContain('R$ 69,90')
    await say(world, 'quero')
    const token = sent[1]!.url!.split('/').at(-1)!
    expect(await confirmOrder(db, token, form)).toBe('ok')
    expect(await confirmOrder(db, token, form)).toBe('gone')
    const found = (await publicOrder(db, token))!
    expect(found.order).toMatchObject({ number: 1, status: 'new', totalCents: 6990, deliveryFeeCents: 500 })
    expect(await stockOf('toque seco')).toBe(17)
    expect(await moveOrder(db, other, found.order.id, 'accepted')).toBeNull()
    expect(await moveOrder(db, mine, found.order.id, 'done')).toBeNull()
    expect((await moveOrder(db, mine, found.order.id, 'refused'))?.status).toBe('refused')
    expect(await stockOf('toque seco')).toBe(18)
    expect(await stockOf('toque seco', other)).toBe(18)
  })
  it('does not confirm what sold out in the meantime', async () => {
    const shop = databaseShop(db, mine, '', null)
    const [found] = await shop.search('escova')
    const { url } = await shop.createOrder([{ productId: found!.id, quantity: 2 }, { productId: found!.id, quantity: 1 }])
    await db.update(product).set({ stock: 2 }).where(eq(product.id, found!.id))
    expect(await confirmOrder(db, url.split('/').at(-1)!, form)).toBe('stock')
    expect((await db.select().from(order))[0]!.status).toBe('draft')
    expect(await stockOf('Escova')).toBe(2)
  })
  it('a pharmacy never sees or orders products of another', async () => {
    const [theirs] = await databaseShop(db, other, '', null).search('protetor')
    const shop = databaseShop(db, mine, '', null)
    expect(await shop.byIds([theirs!.id, 'not-an-id'])).toEqual([])
    await expect(shop.createOrder([{ productId: theirs!.id, quantity: 1 }])).rejects.toThrow()
  })
  it('order form asks for an adult and an address', () => {
    const base = { customerName: 'Ana', pay: 'cash', adult: 'on' }
    expect(orderForm.safeParse({ ...base, how: 'delivery' }).success).toBe(false)
    expect(orderForm.safeParse({ ...base, how: 'pickup' }).success).toBe(true)
    expect(orderForm.safeParse({ ...base, how: 'pickup', adult: undefined }).success).toBe(false)
  })
})

describe('conversation', () => {
  it('the same message twice gets one answer', async () => {
    const { world, sent } = outside()
    const event = incoming('oi', 'wamid.1')
    for (const id of await receive(db, [event, event])) await answer(world, id)
    expect(await receive(db, [event])).toEqual([])
    expect(sent).toHaveLength(1)
  })
  it('messages in pieces get one answer, even with several calls at once', async () => {
    const { world, sent } = outside()
    const [id] = await receive(db, [incoming('oi'), incoming('tem protetor?'), incoming('pele oleosa')])
    await Promise.all([answer(world, id!), answer(world, id!), answer(world, id!)])
    expect(sent).toHaveLength(1)
  })
  it('steps back when the pharmacy answers on the phone, and never talks over it', async () => {
    let echo = false
    const { world, sent } = outside({ brain: () => ({ start: async () => { if (!echo) { echo = true; await receive(db, [{ type: 'echo', phoneNumberId: '111', waId: '5575999990000', id: 'e1', text: 'Oi Ana, é o Paulo!' }]) } return { text: 'Olá!', calls: [], usage: { input: 0, output: 0 } } } }) as unknown as Brain })
    await say(world, 'oi')
    expect(sent).toEqual([])
    expect((await talk()).mode).toBe('person')
    await say(world, 'oi Paulo')
    expect(sent).toEqual([])
  })
  it('danger is answered by rules and handed to a person', async () => {
    const { world, sent } = outside({ brain: () => { throw new Error('the AI was called') } })
    await expect(say(world, 'dor no peito')).rejects.toThrow()
    const safe = outside({ brain: () => ({}) as Brain })
    await say(safe.world, 'dor no peito')
    expect(safe.sent[0]!.text).toContain('192')
    expect(sent).toEqual([])
    expect(await talk()).toMatchObject({ mode: 'person', attention: 'emergency' })
  })
  it('danger goes to the top of the list, and only to this pharmacy', async () => {
    const { world } = outside()
    const from = (waId: string, text: string): Event => ({ ...incoming(text), waId }) as Event
    for (const event of [from('1', 'dor no peito'), from('2', 'quero falar com um atendente'), from('3', 'oi')]) for (const id of await receive(db, [event])) await answer(world, id)
    expect((await openConversations(db, mine)).map((row) => row.waId)).toEqual(['1', '2', '3'])
    expect(await openConversations(db, other)).toEqual([])
  })
  it('an AI that fails becomes a person, not silence', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { world, sent } = outside({ brain: () => ({ start: async () => { throw new Error('overloaded') } }) as unknown as Brain })
    await say(world, 'tem protetor?')
    expect(sent[0]!.text).toContain('farmacêutico')
    expect((await talk()).attention).toBe('failed')
  })
  it('a send that fails is kept and flagged', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { world } = outside({ send: async () => { throw new Error('no') } })
    await say(world, 'oi')
    expect((await db.select().from(message)).map((row) => row.status)).toEqual(['received', 'failed'])
    expect((await talk()).attention).toBe('failed')
  })
  it('audio and photos get a polite answer and a person', async () => {
    const { world, sent } = outside()
    await say(world, null)
    expect(sent[0]!.text).toContain('texto')
    expect((await talk()).attention).toBe('media')
  })
  it('stays quiet: off, trial over, disconnected, after stop', async () => {
    const { world, sent } = outside()
    await db.update(pharmacy).set({ aiOn: false })
    await say(world, 'oi')
    await db.update(pharmacy).set({ aiOn: true, trialEndsAt: new Date(0) })
    await say(world, 'oi')
    await db.update(pharmacy).set({ trialEndsAt: tomorrow() })
    await receive(db, [{ type: 'disconnected', wabaId: 'waba-111', reason: 'PARTNER_REMOVED' }])
    await say(world, 'oi')
    expect(sent).toEqual([])
    expect(isActive({ trialEndsAt: new Date(0), paidUntil: tomorrow() })).toBe(true)
  })
  it('finds what was left without an answer and forgets old chats', async () => {
    await receive(db, [incoming('oi')])
    expect(await forgotten(db)).toEqual([])
    await db.update(conversation).set({ lastCustomerAt: new Date(Date.now() - 600_000) })
    expect(await forgotten(db)).toHaveLength(1)
    await db.update(conversation).set({ lastMessageAt: new Date(Date.now() - 100 * 86_400_000) })
    await forgetOld(db)
    expect(await db.select().from(message)).toEqual([])
  })
})

it('tables are closed to the public API of Supabase', async () => {
  const { rows } = await db.execute(sql`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`) as unknown as { rows: unknown[] }
  expect(rows).toEqual([])
})

describe('Meta', () => {
  const change = (field: string, value: object) => ({ entry: [{ id: 'W', changes: [{ field, value: { metadata: { phone_number_id: '111' }, ...value } }] }] })
  it('reads messages, taps, echoes, statuses and the end of the connection', () => {
    expect(readWebhook(change('messages', { contacts: [{ wa_id: '55', profile: { name: 'Ana' } }], messages: [
      { id: 'a', from: '55', type: 'text', text: { body: ' oi ' } }, { id: 'b', from: '55', type: 'audio' }, { id: 'c', from: '55', type: 'reaction' }, { broken: true },
      { id: 'd', from: '55', type: 'interactive', interactive: { button_reply: { title: 'Sim' } } },
    ], statuses: [{ id: 'x', status: 'read' }, { id: 'y', status: 'weird' }] })).map((event) => [event.type, 'text' in event ? event.text : ''])).toEqual([['status', ''], ['message', 'oi'], ['message', null], ['message', 'Sim']])
    expect(readWebhook(change('smb_message_echoes', { message_echoes: [{ id: 'e', from: '1', to: '55', type: 'text', text: { body: 'ok' } }] }))).toMatchObject([{ type: 'echo', waId: '55' }])
    expect(readWebhook(change('account_update', { event: 'PARTNER_REMOVED', waba_info: { waba_id: 'W2' } }))).toEqual([{ type: 'disconnected', wabaId: 'W2', reason: 'PARTNER_REMOVED' }])
    expect(readWebhook('junk')).toEqual([])
  })
  it('accepts only what Meta signed', () => {
    const good = `sha256=${createHmac('sha256', 's').update('{}').digest('hex')}`
    expect([signedByMeta('{}', good, 's'), signedByMeta('{ }', good, 's'), signedByMeta('{}', null, 's')]).toEqual([true, false, false])
  })
  const meta = (calls: string[], phones = [{ id: 'P', display_phone_number: '+55 75 0000', verified_name: 'Aurora' }]) => (async (url: string, init: RequestInit) => {
    const path = url.replace('https://graph.facebook.com/v27.0/', '').split('?')[0]!
    calls.push(`${init.method} ${path}`)
    return Response.json(path.startsWith('oauth') ? { access_token: 'T' } : path.endsWith('phone_numbers') ? { data: phones } : { success: true })
  }) as unknown as typeof fetch
  const app = { id: '1', secret: 's', version: 'v27.0' }
  it('connects without taking the number off the phone', async () => {
    const calls: string[] = []
    expect(await finishSignup(app, { code: 'c', wabaId: 'W', phoneNumberId: null, keepsApp: true }, '123456', meta(calls))).toMatchObject({ phoneNumberId: 'P', token: 'T' })
    expect(calls).toEqual(['GET oauth/access_token', 'GET W/phone_numbers', 'POST W/subscribed_apps'])
    await finishSignup(app, { code: 'c', wabaId: 'W', phoneNumberId: 'P', keepsApp: false }, '123456', meta(calls))
    expect(calls.at(-1)).toBe('POST P/register')
  })
  it('refuses a number from someone else', async () => {
    await expect(finishSignup(app, { code: 'c', wabaId: 'W', phoneNumberId: 'STOLEN', keepsApp: true }, '1', meta([]))).rejects.toThrow('not in the connected')
  })
  it('respects the size limits', () => expect(JSON.stringify(payload('1', { text: 'a'.repeat(9000), button: { label: 'b'.repeat(40), url: 'u' } })).length).toBeLessThan(1300))
})

it('tokens open only with the right key and owner', () => {
  const sealed = seal('secret', 'key', 'pharmacy-1')
  expect(sealed).not.toContain('secret')
  expect(unseal(sealed, 'key', 'pharmacy-1')).toBe('secret')
  expect(() => unseal(sealed, 'key', 'pharmacy-2')).toThrow()
  expect(() => unseal(sealed, 'other', 'pharmacy-1')).toThrow()
})

it('reads the spreadsheet of the pharmacy', () => {
  const result = readProducts('\uFEFFProduto;Preço;Tipo;Estoque;Benefícios\n"Creme ""Suave""; 50 g";R$ 1.029,90;Cosmético;5;Macio|Sem cheiro\nSem preço;;Higiene;1;\nDipirona;9,90;remédio;1;\nCREME "SUAVE"; 50 G;1;x')
  expect(result.products).toMatchObject([{ name: 'Creme "Suave"; 50 g', priceCents: 102990, kind: 'beauty', stock: 5, benefits: ['Macio', 'Sem cheiro'] }])
  expect(result.problems.map((problem) => problem.reason)).toEqual(['price', 'kind', 'kind'])
  expect(readProducts('a,b\n1,2').missing).toEqual(['name', 'price', 'kind'])
})
