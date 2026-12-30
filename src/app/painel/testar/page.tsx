import { ChatBox } from '@/components/chat-box'
import { has } from '@/env'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'

export default async function Page() {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const hello = row.country === 'br' ? `Oi! Sou a assistente virtual da ${row.name}. O que você procura hoje?` : `Ciao! Sono l'assistente virtuale di ${row.name}. Cosa cerchi oggi?`
  return <div className="page is-narrow try"><h1>{t.tabs.test}</h1><p>{has.ai ? t.chat.test : t.chat.scripted}</p><ChatBox url="/api/test" name={row.assistant} hello={hello} words={{ ...t.chat, error: t.error.generic }} /></div>
}
