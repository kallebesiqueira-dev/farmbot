import { eq } from 'drizzle-orm'
import { CircleCheck } from 'lucide-react'
import { Answers } from '@/components/answers'
import { Connect } from '@/components/connect'
import { ActionForm, Ask, Submit } from '@/components/form'
import { db } from '@/db'
import { channel } from '@/db/schema'
import { env, has } from '@/env'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'
import { disconnect, saveSettings } from '../actions'
import { leave } from './leave'

export default async function Page() {
  const row = await requirePharmacy()
  const all = copy[row.country]
  const t = all.settings
  const [line] = await (await db()).select({ phone: channel.phone, status: channel.status }).from(channel).where(eq(channel.pharmacyId, row.id))
  const button = (label: string) => (has.meta ? <Connect appId={env.META_APP_ID!} configId={env.META_CONFIG_ID!} version={env.META_GRAPH_VERSION} t={t} label={label} /> : <p className="bad">{t.setup}</p>)
  const field = (name: 'name' | 'address' | 'hours' | 'delivery' | 'payment' | 'pharmacist', max: number) => <label className={name === 'name' ? '' : 'is-wide'}>{t[name]}<input name={name} defaultValue={row[name]} maxLength={max} required={name === 'name'} /></label>
  return (
    <div className="page is-narrow">
      <h1>{all.tabs.settings}</h1>
      <section className="line-card" data-on={line?.status === 'on'}><h2>{t.line}</h2>
        {line?.status === 'on' ? <><p className="is-on"><CircleCheck aria-hidden />{t.connected}: <b>{line.phone}</b></p><p>{t.billing}</p><Ask action={disconnect} question={t.disconnectAsk} yes={t.disconnect} no={all.products.cancel}>{t.disconnect}</Ask></>
          : <>{line && <p className="bad">{t.off}: {line.phone}</p>}{button(line ? t.reconnect : t.connect)}</>}
      </section>
      <ActionForm action={saveSettings} className="fields">
        <h2 className="is-wide">{t.assistant}</h2>
        <label>{t.assistantName}<input name="assistant" defaultValue={row.assistant} maxLength={30} required /></label>
        <label className="check"><input type="checkbox" name="aiOn" defaultChecked={row.aiOn} />{t.aiOn}</label>
        <h2 className="is-wide">{t.pharmacy}</h2>
        {field('name', 80)}<label>{t.fee}<input name="deliveryFee" inputMode="decimal" defaultValue={row.deliveryFeeCents === null ? '' : (row.deliveryFeeCents / 100).toFixed(2).replace('.', ',')} /></label>
        {field('address', 200)}{field('hours', 200)}{field('delivery', 300)}{field('payment', 200)}{field('pharmacist', 200)}
        <label className="is-wide">{t.offers}<textarea name="offers" rows={2} maxLength={500} defaultValue={row.offers} /><small>{t.offersHelp}</small></label>
        <div className="is-wide"><h2>{t.answers}</h2><p>{t.answersHelp}</p><Answers initial={row.answers} t={t} /></div>
        <Submit>{t.save}</Submit>
      </ActionForm>
      <form action={leave}><Submit className="btn is-quiet">{all.auth.out}</Submit></form>
    </div>
  )
}
