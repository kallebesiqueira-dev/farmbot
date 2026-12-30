import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { ClaudeBrain } from '@/core/brain'
import { ScriptedBrain } from '@/core/script'
import { db } from '@/db'
import type { channel } from '@/db/schema'
import { env, has, need, production } from '@/env'
import { graph, payload, type Outgoing } from '@/whatsapp/graph'
import { unseal } from './crypto'
import type { Outside } from './inbox'

let client: Anthropic | undefined
export const claude = () => (client ??= new Anthropic({ apiKey: need('ANTHROPIC_API_KEY'), timeout: 25_000, maxRetries: 1 }))

export const brainFor: Outside['brain'] = (pharmacy, seen) =>
  // Real customers never talk to the scripted demo.
  has.ai ? new ClaudeBrain(claude(), env.ANTHROPIC_MODEL) : production ? null : new ScriptedBrain(pharmacy, seen)

export async function sendWhatsapp(line: typeof channel.$inferSelect, to: string, message: Outgoing): Promise<string> {
  const token = unseal(line.token, need('ENCRYPTION_KEY'), line.pharmacyId)
  const answer = await graph<{ messages: { id: string }[] }>(env.META_GRAPH_VERSION, `${line.phoneNumberId}/messages`, token, { method: 'POST', body: payload(to, message) })
  return answer.messages[0]!.id
}

export const outside = async (): Promise<Outside> => ({
  db: await db(), appUrl: env.APP_URL, brain: brainFor, send: sendWhatsapp, wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
})
