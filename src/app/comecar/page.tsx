import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { Door } from '@/components/door'
import { ActionForm, Submit } from '@/components/form'
import { db } from '@/db'
import { pharmacy } from '@/db/schema'
import { copy } from '@/i18n'
import { currentUser } from '@/server/auth'
import { visitorCountry } from '@/server/language'
import { start } from '../painel/actions'

export default async function Page() {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const [found] = await (await db()).select({ id: pharmacy.id }).from(pharmacy).where(eq(pharmacy.ownerId, user.id))
  if (found) redirect('/painel')
  const country = await visitorCountry()
  const t = copy[country]
  return (
    <Door>
      <ActionForm action={start} className="stack">
        <h1>{t.auth.startTitle}</h1>
        <label>{t.auth.pharmacy}<input name="name" required minLength={2} maxLength={80} autoComplete="organization" /></label>
        <fieldset className="pick"><legend>{t.auth.country}</legend><label><input type="radio" name="country" value="br" defaultChecked={country === 'br'} />Brasil</label><label><input type="radio" name="country" value="it" defaultChecked={country === 'it'} />Italia</label></fieldset>
        <Submit>{t.auth.go}</Submit>
      </ActionForm>
    </Door>
  )
}
