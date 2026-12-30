import { ArrowLeft, Bot, TriangleAlert, UserRound } from 'lucide-react'
import Link from 'next/link'
import { ActionForm, Submit } from '@/components/form'
import { Refresh } from '@/components/refresh'
import { Rich } from '@/components/rich'
import { ScrollEnd } from '@/components/scroll-end'
import { db } from '@/db'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'
import { messagesOf, openConversations } from '@/server/inbox'
import { isRecent } from '@/server/shop'
import { reply, setMode } from './actions'

export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const database = await db()
  const [talks, { c }] = await Promise.all([openConversations(database, row.id), searchParams])
  if (!talks.length) return <div className="empty"><Refresh seconds={10} /><Bot aria-hidden /><h1>{t.talks.empty}</h1><p>{t.talks.emptyText}</p><Link className="btn is-main" href="/painel/testar">{t.tabs.test}</Link></div>
  // Chosen from this pharmacy's own list, so an id from elsewhere opens nothing.
  const open = talks.find((talk) => talk.id === c)
  const messages = open ? await messagesOf(database, open.id) : []
  const time = new Intl.DateTimeFormat(t.lang, { hour: '2-digit', minute: '2-digit', timeZone: row.country === 'br' ? 'America/Sao_Paulo' : 'Europe/Rome' })
  const day = new Intl.DateTimeFormat(t.lang, { day: '2-digit', month: '2-digit', timeZone: row.country === 'br' ? 'America/Sao_Paulo' : 'Europe/Rome' })
  const when = (date: Date) => (isRecent(date) ? time : day).format(date)
  return (
    <div className="talks" data-open={Boolean(open)}>
      <Refresh seconds={6} />
      <section className="talk-list"><h1>{t.tabs.talks}</h1>
        <ul>{talks.map((talk) => (
          <li key={talk.id}><Link href={`/painel?c=${talk.id}`} aria-current={talk.id === c ? 'true' : undefined} data-alert={talk.attention ?? undefined}>
            <span className="face">{(talk.name || talk.waId).slice(0, 1)}</span><b>{talk.name || `+${talk.waId}`}</b><time>{when(talk.lastMessageAt)}</time>
            <small>{talk.attention ? <><TriangleAlert aria-hidden />{t.talks.attention[talk.attention]}</> : talk.mode === 'ai' ? <><Bot aria-hidden />{t.talks.ai}</> : <><UserRound aria-hidden />{t.talks.person}</>}</small>
          </Link></li>
        ))}</ul>
      </section>
      {open ? (
        <section className="talk">
          <header><Link className="icon only-phone" href="/painel" aria-label={t.talks.back}><ArrowLeft aria-hidden /></Link><div><b>{open.name || `+${open.waId}`}</b><small>+{open.waId}</small></div>
            <form action={setMode}><input type="hidden" name="id" value={open.id} /><Submit className={open.mode === 'ai' ? 'btn' : 'btn is-main'} name="mode" value={open.mode === 'ai' ? 'person' : 'ai'}>{open.mode === 'ai' ? t.talks.take : t.talks.giveBack}</Submit></form>
          </header>
          {open.attention && <p className="notice" data-alert={open.attention}><TriangleAlert aria-hidden />{t.talks.attention[open.attention]}</p>}
          <ScrollEnd watch={messages.length}>{messages.map((item) => (
            <div key={item.id} className={`line is-${item.author === 'customer' ? 'customer' : 'shop'}`} data-by={item.author}>
              <p><Rich text={item.text} /></p><small>{item.author === 'ai' ? 'IA · ' : ''}{when(item.createdAt)}{item.orderId ? ` · ${t.talks.button}` : ''}{item.status === 'failed' ? ` · ${t.talks.failed}` : ''}</small>
            </div>
          ))}</ScrollEnd>
          <ActionForm action={reply} className="answer" key={open.id} resetOnOk><input type="hidden" name="id" value={open.id} /><textarea name="text" required maxLength={4000} rows={2} placeholder={t.talks.write} aria-label={t.talks.write} /><Submit>{t.talks.send}</Submit></ActionForm>
        </section>
      ) : <section className="talk is-none"><p>{t.talks.pick}</p></section>}
    </div>
  )
}
