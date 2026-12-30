import { graph, GraphError } from './graph'

export interface MetaApp { id: string; secret: string; version: string }
export interface Signup { code: string; wabaId: string; phoneNumberId: string | null; /** The number stays on the WhatsApp Business app. */ keepsApp: boolean }
export interface Line { wabaId: string; phoneNumberId: string; phone: string; verifiedName: string; token: string }

interface Phones { data: { id: string; display_phone_number: string; verified_name?: string }[] }

/** Second half of the button: turns the code from Meta's window into a line that sends and receives. */
export async function finishSignup(app: MetaApp, signup: Signup, pin: string, fetcher: typeof fetch = fetch): Promise<Line> {
  const query = new URLSearchParams({ client_id: app.id, client_secret: app.secret, code: signup.code })
  const { access_token: token } = await graph<{ access_token?: string }>(app.version, `oauth/access_token?${query}`, null, {}, fetcher)
  if (!token) throw new GraphError('Meta sent no token', 0, null)

  // The ids came from the browser. Asking with this token proves they belong to who signed in.
  const phones = await graph<Phones>(app.version, `${signup.wabaId}/phone_numbers?fields=id,display_phone_number,verified_name`, token, {}, fetcher)
  const phone = signup.phoneNumberId ? phones.data.find(({ id }) => id === signup.phoneNumberId) : phones.data.length === 1 ? phones.data[0] : undefined
  if (!phone) throw new GraphError('This number is not in the connected account', 0, null)

  await graph(app.version, `${signup.wabaId}/subscribed_apps`, token, { method: 'POST' }, fetcher)
  // A number that lives on the app is already registered: doing it again would take it off the phone.
  if (!signup.keepsApp) await graph(app.version, `${phone.id}/register`, token, { method: 'POST', body: { messaging_product: 'whatsapp', pin } }, fetcher)

  return { wabaId: signup.wabaId, phoneNumberId: phone.id, phone: phone.display_phone_number, verifiedName: phone.verified_name ?? '', token }
}
