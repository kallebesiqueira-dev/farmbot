import 'server-only'
import { z } from 'zod'

const optional = z.string().trim().optional().transform((value) => value || undefined)

const schema = z.object({
  DATABASE_URL: optional,
  APP_URL: z.string().url().default('http://localhost:3000').transform((url) => url.replace(/\/$/, '')),
  AUTH_SECRET: optional,
  ENCRYPTION_KEY: optional,
  ANTHROPIC_API_KEY: optional,
  ANTHROPIC_MODEL: z.string().default('claude-sonnet-5-6'),
  META_APP_ID: optional, META_APP_SECRET: optional, META_CONFIG_ID: optional, META_VERIFY_TOKEN: optional,
  META_GRAPH_VERSION: z.string().regex(/^v\d+\.\d+$/).default('v27.0'),
  RESEND_API_KEY: optional, EMAIL_FROM: optional,
  CRON_SECRET: optional,
  CHECKOUT_URL_BR: optional, CHECKOUT_URL_IT: optional,
  SUPPORT_WHATSAPP: optional,
})

export const env = schema.parse(process.env)
export const production = process.env.NODE_ENV === 'production'

/** Fails where it is needed, with a name to look for, instead of breaking the whole app. */
export function need(name: keyof typeof env): string {
  const value = env[name]
  if (!value) throw new Error(`Missing ${name}. See .env.example.`)
  return value
}

export const has = {
  ai: Boolean(env.ANTHROPIC_API_KEY),
  meta: Boolean(env.META_APP_ID && env.META_APP_SECRET && env.META_CONFIG_ID && env.META_VERIFY_TOKEN && env.ENCRYPTION_KEY),
  email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
}
