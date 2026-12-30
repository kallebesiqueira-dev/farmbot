import { sql } from 'drizzle-orm'
import { bigint, boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import type { Answer, Attention, Country, Kind, Pitch } from '@/core/types'

const id = () => uuid('id').primaryKey().defaultRandom()
const at = (name: string) => timestamp(name, { withTimezone: true })
const created = () => at('created_at').notNull().defaultNow()

/* Accounts: the shape Better Auth expects. */
export const user = pgTable('user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(), emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'), createdAt: created(), updatedAt: at('updated_at').notNull().defaultNow(),
})
export const session = pgTable('session', {
  id: text('id').primaryKey(), expiresAt: at('expires_at').notNull(), token: text('token').notNull().unique(), ipAddress: text('ip_address'), userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }), createdAt: created(), updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [index().on(t.userId)])
export const account = pgTable('account', {
  id: text('id').primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(), userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'), accessTokenExpiresAt: at('access_token_expires_at'), refreshTokenExpiresAt: at('refresh_token_expires_at'),
  scope: text('scope'), password: text('password'), createdAt: created(), updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [index().on(t.userId)])
export const verification = pgTable('verification', {
  id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(), expiresAt: at('expires_at').notNull(), createdAt: created(), updatedAt: at('updated_at').notNull().defaultNow(),
}, (t) => [index().on(t.identifier)])
export const rateLimit = pgTable('rate_limit', { id: text('id').primaryKey(), key: text('key').notNull().unique(), count: integer('count').notNull(), lastRequest: bigint('last_request', { mode: 'number' }).notNull() })

/* The product. */
export const pharmacy = pgTable('pharmacy', {
  id: id(),
  ownerId: text('owner_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), country: text('country').$type<Country>().notNull(), assistant: text('assistant').notNull(),
  address: text('address').notNull().default(''), hours: text('hours').notNull().default(''), delivery: text('delivery').notNull().default(''), deliveryFeeCents: integer('delivery_fee_cents'),
  payment: text('payment').notNull().default(''), pharmacist: text('pharmacist').notNull().default(''), offers: text('offers').notNull().default(''),
  answers: jsonb('answers').$type<Answer[]>().notNull().default([]),
  aiOn: boolean('ai_on').notNull().default(true),
  trialEndsAt: at('trial_ends_at').notNull(), paidUntil: at('paid_until'),
  createdAt: created(),
}, (t) => [check('country', sql`${t.country} in ('br', 'it')`)])

const ofPharmacy = () => uuid('pharmacy_id').notNull().references(() => pharmacy.id, { onDelete: 'cascade' })

export const product = pgTable('product', {
  id: id(), pharmacyId: ofPharmacy(),
  name: text('name').notNull(), brand: text('brand').notNull().default(''), kind: text('kind').$type<Kind>().notNull(), priceCents: integer('price_cents').notNull(), stock: integer('stock').notNull().default(0),
  description: text('description').notNull().default(''), benefits: jsonb('benefits').$type<string[]>().notNull().default([]), howToUse: text('how_to_use').notNull().default(''), warnings: text('warnings').notNull().default(''),
  pitch: jsonb('pitch').$type<Pitch>(), pitchApproved: boolean('pitch_approved').notNull().default(false),
  active: boolean('active').notNull().default(true), createdAt: created(),
  /** The same name in capitals is the same product. */
  nameKey: text('name_key').generatedAlwaysAs(sql`lower(name)`),
}, (t) => [index().on(t.pharmacyId, t.active), uniqueIndex('product_name').on(t.pharmacyId, t.nameKey), check('price', sql`${t.priceCents} >= 0`), check('stock', sql`${t.stock} >= 0`)])

export const channel = pgTable('channel', {
  pharmacyId: uuid('pharmacy_id').primaryKey().references(() => pharmacy.id, { onDelete: 'cascade' }),
  wabaId: text('waba_id').notNull(), phoneNumberId: text('phone_number_id').notNull().unique(), phone: text('phone').notNull(), verifiedName: text('verified_name').notNull().default(''),
  /** AES-256-GCM. The key is not in the database. */
  token: text('token').notNull(),
  status: text('status').$type<'on' | 'off'>().notNull().default('on'), offReason: text('off_reason'), connectedAt: at('connected_at').notNull().defaultNow(),
})

export const conversation = pgTable('conversation', {
  id: id(), pharmacyId: ofPharmacy(), waId: text('wa_id').notNull(), name: text('name').notNull().default(''),
  mode: text('mode').$type<'ai' | 'person'>().notNull().default('ai'), attention: text('attention').$type<Attention>(), attentionNote: text('attention_note'),
  seen: jsonb('seen').$type<string[]>().notNull().default([]), optedOut: boolean('opted_out').notNull().default(false),
  /** While set, somebody is already writing the answer. */
  answeringUntil: at('answering_until'),
  lastCustomerAt: at('last_customer_at'), lastMessageAt: at('last_message_at').notNull().defaultNow(), createdAt: created(),
}, (t) => [uniqueIndex().on(t.pharmacyId, t.waId), index().on(t.pharmacyId, t.lastMessageAt)])

export const message = pgTable('message', {
  id: id(), conversationId: uuid('conversation_id').notNull().references(() => conversation.id, { onDelete: 'cascade' }),
  author: text('author').$type<'customer' | 'ai' | 'person'>().notNull(), text: text('text').notNull(),
  /** Meta may deliver the same message more than once. */
  waId: text('wa_id').unique(),
  status: text('status').$type<'received' | 'sent' | 'delivered' | 'read' | 'failed'>().notNull(), orderId: uuid('order_id'), createdAt: created(),
}, (t) => [index().on(t.conversationId, t.createdAt)])

export const order = pgTable('order', {
  id: id(), pharmacyId: ofPharmacy(), conversationId: uuid('conversation_id').references(() => conversation.id, { onDelete: 'set null' }),
  number: integer('number').notNull(), token: text('token').notNull().unique(),
  status: text('status').$type<OrderStatus>().notNull().default('draft'),
  totalCents: integer('total_cents').notNull(), deliveryFeeCents: integer('delivery_fee_cents').notNull().default(0),
  how: text('how').$type<'pickup' | 'delivery'>(), customerName: text('customer_name'), address: text('address'), pay: text('pay'), note: text('note'),
  confirmedAt: at('confirmed_at'), createdAt: created(),
}, (t) => [uniqueIndex().on(t.pharmacyId, t.number), index().on(t.pharmacyId, t.status)])
export type OrderStatus = 'draft' | 'new' | 'accepted' | 'done' | 'refused'

export const orderItem = pgTable('order_item', {
  orderId: uuid('order_id').notNull().references(() => order.id, { onDelete: 'cascade' }), productId: uuid('product_id').notNull(),
  name: text('name').notNull(), quantity: integer('quantity').notNull(), priceCents: integer('price_cents').notNull(),
}, (t) => [primaryKey({ columns: [t.orderId, t.productId] }), check('quantity', sql`${t.quantity} > 0`)])

/** Money and tokens spent by the AI, per month. */
export const usage = pgTable('usage', {
  pharmacyId: ofPharmacy(), month: text('month').notNull(), replies: integer('replies').notNull().default(0), inputTokens: integer('input_tokens').notNull().default(0), outputTokens: integer('output_tokens').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.pharmacyId, t.month] })])
