import { z } from 'zod'

/** The test chat keeps the conversation in the browser and sends it back each time. */
export const chatRequest = z.object({
  turns: z.array(z.object({ role: z.enum(['customer', 'shop']), text: z.string().trim().min(1).max(1500) })).min(1).max(40).refine((turns) => turns.at(-1)!.role === 'customer'),
  seen: z.array(z.string().max(40)).max(20).default([]),
})
export interface ChatAnswer { text: string; seen: string[]; attention: string | null; order: { total: string; lines: { name: string; quantity: number }[] } | null }
