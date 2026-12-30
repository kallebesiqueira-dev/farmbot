import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { unsupported } from '@/core/guard'
import type { Country, Pitch, Product } from '@/core/types'

const pitch = z.object({ summary: z.string().max(300), ask: z.array(z.string().max(200)).max(3), objections: z.array(z.object({ says: z.string().max(120), answer: z.string().max(400) })).max(4) })
const text = { type: 'string' } as const
const list = (items: object) => ({ type: 'array', items })
const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })

/** Prepares how to sell one product, only from its own record. The pharmacy reads and approves it. */
export async function preparePitch(client: Pick<Anthropic, 'messages'>, model: string, product: Product, country: Country): Promise<Pitch | null> {
  const record = { name: product.name, brand: product.brand, description: product.description, benefits: product.benefits, how_to_use: product.howToUse, warnings: product.warnings }
  const response = await client.messages.create({
    model, max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: object({ summary: text, ask: list(text), objections: list(object({ says: text, answer: text })) }) } },
    system: `You prepare the salesperson of a pharmacy. Write in ${country === 'br' ? 'Brazilian Portuguese' : 'Italian'}, in short spoken sentences.
Use ONLY the record. No price, discount, result, study, dose or comparison that isn't in it. No health claims beyond the record.
summary: who this is for and what it solves, one sentence. ask: up to 2 questions that show if it fits this customer. objections: up to 3 real doubts a customer has at the counter, each with an honest answer. If the record can't answer a doubt, leave it out.`,
    messages: [{ role: 'user', content: JSON.stringify(record) }],
  })
  const body = response.content.find((block) => block.type === 'text')
  if (body?.type !== 'text' || response.stop_reason !== 'end_turn') return null
  let data: unknown
  try { data = JSON.parse(body.text) } catch { return null }
  const parsed = pitch.safeParse(data)
  if (!parsed.success) return null
  const facts = { amounts: [], texts: [JSON.stringify(Object.values(record))] }
  const clean = (value: string) => unsupported(value, facts).length === 0
  return clean(parsed.data.summary) ? { summary: parsed.data.summary, ask: parsed.data.ask.filter(clean), objections: parsed.data.objections.filter(({ answer }) => clean(answer)) } : null
}
