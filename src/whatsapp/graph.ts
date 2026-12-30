export class GraphError extends Error {
  constructor(message: string, readonly status: number, readonly code: number | null) { super(message) }
}

/** Calls the Graph API. It never retries a send: a message that timed out may have arrived. */
export async function graph<T>(version: string, path: string, token: string | null, init: { method?: string; body?: object } = {}, fetcher: typeof fetch = fetch): Promise<T> {
  let response: Response
  try {
    response = await fetcher(`https://graph.facebook.com/${version}/${path}`, {
      method: init.method ?? 'GET',
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(init.body ? { 'content-type': 'application/json' } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new GraphError('Meta did not answer', 0, null)
  }
  const data = await response.json().catch(() => ({})) as { error?: { message?: string; code?: number } }
  if (!response.ok || data.error) throw new GraphError(data.error?.message ?? `HTTP ${response.status}`, response.status, data.error?.code ?? null)
  return data as T
}

export interface Outgoing { text: string; button?: { label: string; url: string } }

/** WhatsApp cuts an interactive message at 1024 characters and a text at 4096. */
export const payload = (to: string, { text, button }: Outgoing): object => ({
  messaging_product: 'whatsapp', recipient_type: 'individual', to,
  ...(button
    ? { type: 'interactive', interactive: { type: 'cta_url', body: { text: text.slice(0, 1024) }, action: { name: 'cta_url', parameters: { display_text: button.label.slice(0, 20), url: button.url } } } }
    : { type: 'text', text: { body: text.slice(0, 4096), preview_url: false } }),
})
