import { after } from 'next/server'
import { db } from '@/db'
import { need } from '@/env'
import { sameText, signedByMeta } from '@/server/crypto'
import { answer, receive } from '@/server/inbox'
import { outside } from '@/server/outside'
import { readWebhook } from '@/whatsapp/webhook'

export const maxDuration = 120

/** Meta checks the address once, when the webhook is registered. */
export function GET(request: Request) {
  const query = new URL(request.url).searchParams
  const known = query.get('hub.mode') === 'subscribe' && sameText(query.get('hub.verify_token') ?? '', need('META_VERIFY_TOKEN'))
  return known ? new Response(query.get('hub.challenge')) : new Response(null, { status: 403 })
}

export async function POST(request: Request) {
  const body = await request.text()
  if (!signedByMeta(body, request.headers.get('x-hub-signature-256'), need('META_APP_SECRET'))) return new Response(null, { status: 401 })
  let data: unknown
  try { data = JSON.parse(body) } catch { return new Response(null, { status: 400 }) }
  // Saved before answering 200: if this fails, Meta sends it again.
  const waiting = await receive(await db(), readWebhook(data))
  after(async () => {
    const world = await outside()
    const done = await Promise.allSettled(waiting.map((id) => answer(world, id)))
    for (const result of done) if (result.status === 'rejected') console.error('answer failed', result.reason instanceof Error ? result.reason.name : 'unknown')
  })
  return new Response(null, { status: 200 })
}
