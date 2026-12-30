import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AuthForm } from '@/components/auth-form'
import { Door } from '@/components/door'
import { has } from '@/env'
import { copy } from '@/i18n'
import { currentUser } from '@/server/auth'
import { visitorCountry } from '@/server/language'

export default async function Page() {
  if (await currentUser()) redirect('/painel')
  const t = copy[await visitorCountry()]
  return <Door><Suspense><AuthForm mode="forgot" t={t.auth} email={has.email} /></Suspense></Door>
}
