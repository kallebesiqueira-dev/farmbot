import { ShoppingBag } from 'lucide-react'
import { Submit } from '@/components/form'
import { Refresh } from '@/components/refresh'
import { money } from '@/core/money'
import { db } from '@/db'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'
import { listOrders } from '@/server/orders'
import { setOrder } from '../actions'

export default async function Page() {
  const row = await requirePharmacy()
  const t = copy[row.country].order
  const orders = await listOrders(await db(), row.id)
  if (!orders.length) return <div className="empty"><Refresh seconds={15} /><ShoppingBag aria-hidden /><h1>{t.empty}</h1><p>{t.emptyText}</p></div>
  const when = new Intl.DateTimeFormat(copy[row.country].lang, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: row.country === 'br' ? 'America/Sao_Paulo' : 'Europe/Rome' })
  return (
    <div className="page"><Refresh seconds={15} /><h1>{copy[row.country].tabs.orders}</h1>
      <ul className="orders">{orders.map((order) => (
        <li key={order.id} data-status={order.status}>
          <header><b>{order.number}</b><div><strong>{order.customerName}</strong><small>{order.confirmedAt && when.format(order.confirmedAt)}{order.waId && <> · <a href={`https://wa.me/${order.waId}`}>+{order.waId}</a></>}</small></div><span className="state">{t.status[order.status]}</span></header>
          <ul>{order.items.map((item) => <li key={item.productId}><span>{item.quantity} × {item.name}</span><span>{money(item.priceCents * item.quantity, row.country)}</span></li>)}{order.deliveryFeeCents > 0 && <li><span>{t.fee}</span><span>{money(order.deliveryFeeCents, row.country)}</span></li>}</ul>
          <p className="sum"><span>{t.total}</span><b>{money(order.totalCents + order.deliveryFeeCents, row.country)}</b></p>
          <p>{order.how && t[order.how]}{order.address && `: ${order.address}`} · {order.pay && t.pay[order.pay as 'pix']}</p>{order.note && <p className="note">{order.note}</p>}
          {(order.status === 'new' || order.status === 'accepted') && <form action={setOrder}><input type="hidden" name="id" value={order.id} />{order.status === 'new' ? <Submit name="to" value="accepted">{t.accept}</Submit> : <Submit name="to" value="done">{t.finish}</Submit>}<Submit className="btn is-quiet" name="to" value="refused">{t.refuse}</Submit></form>}
        </li>
      ))}</ul>
    </div>
  )
}
