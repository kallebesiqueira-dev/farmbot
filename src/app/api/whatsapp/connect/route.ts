import { and, eq, ne } from 'drizzle-orm'
import { randomInt } from 'node:crypto'
import { z } from 'zod'
import { db } from '@/db'
import { channel } from '@/db/schema'
import { env, has, need } from '@/env'
import { requirePharmacy } from '@/server/auth'
import { seal } from '@/server/crypto'
import { tooMany } from '@/server/limit'
import { finishSignup } from '@/whatsapp/connect'
import { GraphError } from '@/whatsapp/graph'

const id = z.string().regex(/^\d{5,25}$/)
const body = z.object({ code: z.string().min(10).max(2000), wabaId: id, phoneNumberId: id.nullable(), keepsApp: z.boolean() })

export async function POST(request: Request) {
  const pharmacy = await requirePharmacy()
  // Only from our own page.
  if (request.headers.get('origin') !== new URL(env.APP_URL).origin) return Response.json({ error: 'origin' }, { status: 403 })
  if (!has.meta) return Response.json({ error: 'setup' }, { status: 503 })
  if (tooMany(`connect:${pharmacy.id}`, 5)) return Response.json({ error: 'slow' }, { status: 429 })
  const parsed = body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 })
  try {
    const line = await finishSignup({ id: need('META_APP_ID'), secret: need('META_APP_SECRET'), version: env.META_GRAPH_VERSION }, parsed.data, String(randomInt(100_000, 1_000_000)))
    const database = await db()
    const [taken] = await database.select({ id: channel.pharmacyId }).from(channel).where(and(eq(channel.phoneNumberId, line.phoneNumberId), ne(channel.pharmacyId, pharmacy.id)))
    if (taken) return Response.json({ error: 'taken' }, { status: 409 })
    const row = { ...line, token: seal(line.token, need('ENCRYPTION_KEY'), pharmacy.id), status: 'on' as const, offReason: null, connectedAt: new Date() }
    await database.insert(channel).values({ pharmacyId: pharmacy.id, ...row }).onConflictDoUpdate({ target: channel.pharmacyId, set: row })
    return Response.json({ phone: line.phone })
  } catch (error) {
    if (!(error instanceof GraphError)) throw error
    console.error('connect failed', { status: error.status, code: error.code })
    return Response.json({ error: 'meta' }, { status: 502 })
  }
}
