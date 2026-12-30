import 'server-only'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { env, production } from '@/env'
import * as schema from './schema'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

async function open(): Promise<Db> {
  if (env.DATABASE_URL) {
    const [{ drizzle }, { default: postgres }] = await Promise.all([import('drizzle-orm/postgres-js'), import('postgres')])
    // prepare: false works with the connection pooler of Supabase.
    return drizzle(postgres(env.DATABASE_URL, { prepare: false, max: 5 }), { schema }) as unknown as Db
  }
  if (production && process.env.ALLOW_LOCAL_DB !== 'true') throw new Error('Missing DATABASE_URL. See .env.example.')
  // On your computer there is nothing to install: a real Postgres runs inside Node, in .data/
  const [{ drizzle }, { migrate }, { PGlite }] = await Promise.all([import('drizzle-orm/pglite'), import('drizzle-orm/pglite/migrator'), import('@electric-sql/pglite')])
  const db = drizzle(new PGlite('./.data'), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
  return db as unknown as Db
}

// Next reloads modules while developing: keep one connection.
const store = globalThis as { farmbotDb?: Promise<Db> }
export const db = (): Promise<Db> => (store.farmbotDb ??= open().catch((error) => { store.farmbotDb = undefined; throw error }))
