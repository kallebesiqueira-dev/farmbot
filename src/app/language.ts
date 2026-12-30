'use server'
import { cookies } from 'next/headers'

export async function chooseCountry(form: FormData): Promise<void> {
  const value = form.get('country')
  if (value === 'br' || value === 'it') (await cookies()).set('country', value, { maxAge: 31_536_000, sameSite: 'lax' })
}
