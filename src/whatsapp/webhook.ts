import { z } from 'zod'

const text = z.object({ body: z.string() })
const item = z.object({
  id: z.string(), from: z.string().optional(), to: z.string().optional(), type: z.string(),
  text: text.optional(), button: z.object({ text: z.string() }).optional(),
  interactive: z.object({ button_reply: z.object({ title: z.string() }).optional(), list_reply: z.object({ title: z.string() }).optional() }).optional(),
  image: z.object({ caption: z.string().optional() }).optional(),
})
const value = z.object({
  metadata: z.object({ phone_number_id: z.string() }).optional(),
  contacts: z.array(z.object({ wa_id: z.string().optional(), profile: z.object({ name: z.string().optional() }).optional() })).optional(),
  messages: z.array(z.unknown()).optional(), message_echoes: z.array(z.unknown()).optional(),
  statuses: z.array(z.object({ id: z.string(), status: z.string() })).optional(),
  event: z.string().optional(), waba_info: z.object({ waba_id: z.string().optional() }).optional(),
})
const envelope = z.object({ entry: z.array(z.object({ id: z.string(), changes: z.array(z.object({ field: z.string(), value: z.unknown() })) })) })

export type Event =
  | { type: 'message'; phoneNumberId: string; waId: string; id: string; name: string; text: string | null }
  /** The pharmacy answered from the WhatsApp app on its phone. */
  | { type: 'echo'; phoneNumberId: string; waId: string; id: string; text: string }
  | { type: 'status'; id: string; status: 'sent' | 'delivered' | 'read' | 'failed' }
  | { type: 'disconnected'; wabaId: string; reason: string }

const IGNORED = new Set(['reaction', 'unsupported', 'system', 'edit', 'revoke'])
const GONE = new Set(['PARTNER_REMOVED', 'ACCOUNT_OFFBOARDED', 'ACCOUNT_DELETED', 'DISABLED_UPDATE', 'PARTNER_APP_UNINSTALLED'])
const STATUS = new Set(['sent', 'delivered', 'read', 'failed'])

const words = (message: z.infer<typeof item>): string | null =>
  message.text?.body ?? message.button?.text ?? message.interactive?.button_reply?.title ?? message.interactive?.list_reply?.title ?? message.image?.caption ?? null

/** Reads what matters and skips the rest: one strange item never blocks the others. */
export function readWebhook(body: unknown): Event[] {
  const parsed = envelope.safeParse(body)
  if (!parsed.success) return []
  const events: Event[] = []
  for (const entry of parsed.data.entry) {
    for (const change of entry.changes) {
      const read = value.safeParse(change.value)
      if (!read.success) continue
      const { data } = read
      const phoneNumberId = data.metadata?.phone_number_id
      if (change.field === 'account_update' && data.event && GONE.has(data.event)) {
        events.push({ type: 'disconnected', wabaId: data.waba_info?.waba_id ?? entry.id, reason: data.event })
      }
      if (!phoneNumberId) continue
      if (change.field === 'messages') {
        for (const status of data.statuses ?? []) if (STATUS.has(status.status)) events.push({ type: 'status', id: status.id, status: status.status as 'sent' })
        for (const raw of data.messages ?? []) {
          const message = item.safeParse(raw)
          if (!message.success || !message.data.from || IGNORED.has(message.data.type)) continue
          const { from, id } = message.data
          const contact = data.contacts?.find((person) => person.wa_id === from) ?? data.contacts?.[0]
          events.push({ type: 'message', phoneNumberId, waId: from, id, name: contact?.profile?.name ?? '', text: words(message.data)?.trim() || null })
        }
      }
      if (change.field === 'smb_message_echoes') {
        for (const raw of data.message_echoes ?? []) {
          const message = item.safeParse(raw)
          if (!message.success || !message.data.to || IGNORED.has(message.data.type)) continue
          events.push({ type: 'echo', phoneNumberId, waId: message.data.to, id: message.data.id, text: words(message.data) ?? '[mídia]' })
        }
      }
    }
  }
  return events
}
