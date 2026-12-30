import { db } from '@/db'
import { need } from '@/env'
import { sameText } from '@/server/crypto'
import { answer, forgetOld, forgotten } from '@/server/inbox'
import { outside } from '@/server/outside'

export const maxDuration = 300

/** Picks up messages left without an answer and deletes conversations older than 90 days. */
export async function GET(request: Request) {
  if (!sameText(request.headers.get('authorization') ?? '', `Bearer ${need('CRON_SECRET')}`)) return new Response(null, { status: 401 })
  const database = await db()
  const world = await outside()
  const ids = await forgotten(database)
  const done = await Promise.allSettled(ids.map((id) => answer(world, id)))
  await forgetOld(database)
  return Response.json({ found: ids.length, failed: done.filter((result) => result.status === 'rejected').length })
}
