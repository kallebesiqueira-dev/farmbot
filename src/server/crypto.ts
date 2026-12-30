import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const keyFrom = (secret: string) => createHash('sha256').update(secret).digest()

/** `context` ties the text to its owner: a token copied to another pharmacy's row does not open. */
export function seal(text: string, secret: string, context: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv).setAAD(Buffer.from(context))
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.')
}

export function unseal(sealed: string, secret: string, context: string): string {
  const [iv, tag, body] = sealed.split('.').map((part) => Buffer.from(part, 'base64url'))
  if (!iv || !tag || !body) throw new Error('Broken token')
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), iv, { authTagLength: 16 }).setAAD(Buffer.from(context)).setAuthTag(tag)
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8')
}

export const sameText = (a: string, b: string): boolean => {
  const [left, right] = [a, b].map((text) => createHash('sha256').update(text).digest())
  return timingSafeEqual(left!, right!)
}

/** Meta signs every webhook with the app secret. */
export const signedByMeta = (body: string, header: string | null, secret: string): boolean =>
  sameText(header ?? '', `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`)

export const randomToken = (): string => randomBytes(18).toString('base64url')
