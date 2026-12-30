import 'server-only'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db } from '@/db'
import * as schema from '@/db/schema'
import { env, has, need, production } from '@/env'
import { BRAND } from '@/lib/brand'

async function email(to: string, subject: string, text: string) {
  if (!has.email) return
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }), signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) console.error('email failed', response.status)
}

const create = async () => betterAuth({
  appName: BRAND,
  baseURL: env.APP_URL,
  secret: production ? need('AUTH_SECRET') : env.AUTH_SECRET ?? 'only-for-local-development-0123456789',
  database: drizzleAdapter(await db(), { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true, minPasswordLength: 10, requireEmailVerification: has.email, revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => email(user.email, `${BRAND}: nova senha / nuova password`, `Para criar uma nova senha / Per creare una nuova password:\n${url}\n\nSe não foi você, ignore. / Se non sei stato tu, ignora.`),
  },
  emailVerification: {
    sendOnSignUp: has.email, autoSignInAfterVerification: true,
    sendVerificationEmail: ({ user, url }) => email(user.email, `${BRAND}: confirme seu e-mail / conferma la tua email`, `Confirme aqui / Conferma qui:\n${url}`),
  },
  rateLimit: { enabled: production, storage: 'database', window: 60, max: 60 },
  plugins: [nextCookies()],
})
let instance: ReturnType<typeof create> | undefined
export const auth = () => (instance ??= create().catch((error) => { instance = undefined; throw error }))

export const currentUser = cache(async () => (await (await auth()).api.getSession({ headers: await headers() }))?.user ?? null)

/** The pharmacy of who is signed in. Every page and action of the panel starts here. */
export const requirePharmacy = cache(async () => {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const [row] = await (await db()).select().from(schema.pharmacy).where(eq(schema.pharmacy.ownerId, user.id))
  if (!row) redirect('/comecar')
  return row
})
