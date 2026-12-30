import { CircleCheck, Clock } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { inArray } from 'drizzle-orm'
import { ActionForm, Submit } from '@/components/form'
import { money } from '@/core/money'
import { db } from '@/db'
import { product } from '@/db/schema'
import { copy } from '@/i18n'
import { publicOrder } from '@/server/orders'
import { confirm } from './actions'
import { How } from './how'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const database = await db()
  const found = await publicOrder(database, token)
  if (!found) notFound()
  const { order, pharmacy, items } = found
  const t = copy[pharmacy.country].order
  const kinds = await database.select({ kind: product.kind }).from(product).where(inArray(product.id, items.map((item) => item.productId)))
  const shell = (children: React.ReactNode) => <main className="receipt" lang={copy[pharmacy.country].lang}><header><b>{pharmacy.name}</b><span>{pharmacy.address}</span></header>{children}</main>
  if (found.expired || order.status === 'refused') return shell(<div className="receipt-end"><Clock aria-hidden /><h1>{t.page.gone}</h1><p>{t.page.goneText}</p></div>)
  const list = <><ul className="receipt-items">{items.map((item) => <li key={item.productId}><span>{item.quantity} × {item.name}</span><span>{money(item.priceCents * item.quantity, pharmacy.country)}</span></li>)}{order.deliveryFeeCents > 0 && <li><span>{t.fee}</span><span>{money(order.deliveryFeeCents, pharmacy.country)}</span></li>}<li className="is-sum"><span>{t.total}</span><b>{money(order.totalCents + order.deliveryFeeCents, pharmacy.country)}</b></li></ul></>
  if (order.status !== 'draft') return shell(<><div className="receipt-end"><CircleCheck aria-hidden /><h1>{t.page.done}</h1><p>{t.page.doneText}</p></div><p className="receipt-number">{t.page.title} {order.number}</p>{list}</>)
  return shell(
    <><h1>{t.page.title}</h1>{list}
      {kinds.some(({ kind }) => kind === 'otc') && <p className="notice">{t.page.medicine}</p>}
      <ActionForm action={confirm} className="stack">
        <input type="hidden" name="token" value={token} />
        <How t={{ how: t.page.how, pickup: t.pickup, delivery: t.delivery, address: t.page.address, none: t.page.noDelivery }} fee={pharmacy.deliveryFeeCents === null ? null : money(pharmacy.deliveryFeeCents, pharmacy.country)} />
        <label>{t.page.name}<input name="customerName" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <fieldset className="pick"><legend>{t.page.pay}</legend>{(pharmacy.country === 'br' ? ['pix', 'card', 'cash'] as const : ['card', 'cash'] as const).map((pay, i) => <label key={pay}><input type="radio" name="pay" value={pay} defaultChecked={i === 0} />{t.pay[pay]}</label>)}<small>{t.page.payText}</small></fieldset>
        <label>{t.page.note}<input name="note" maxLength={300} /></label>
        <label className="check"><input type="checkbox" name="adult" required />{t.page.adult}</label>
        <Submit className="btn is-big">{t.page.confirm}</Submit>
      </ActionForm></>,
  )
}
