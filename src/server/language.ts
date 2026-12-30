import 'server-only'
import { cookies, headers } from 'next/headers'
import type { Country } from '@/core/types'

/** Before signing in: what the person chose, or what the browser asks for. */
export async function visitorCountry(): Promise<Country> {
  const chosen = (await cookies()).get('country')?.value
  if (chosen === 'br' || chosen === 'it') return chosen
  return ((await headers()).get('accept-language') ?? '').toLowerCase().startsWith('it') ? 'it' : 'br'
}
