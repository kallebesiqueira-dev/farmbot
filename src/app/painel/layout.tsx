import { and, count, eq, isNotNull } from 'drizzle-orm'
import { FlaskConical } from 'lucide-react'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { PanelNav } from '@/components/panel-nav'
import { db } from '@/db'
import { conversation, order } from '@/db/schema'
import { env } from '@/env'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'
import { daysLeft, isActive } from '@/server/shop'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const row = await requirePharmacy()
  const t = copy[row.country]
  const database = await db()
  const [[talks], [orders]] = await Promise.all([
    database.select({ n: count() }).from(conversation).where(and(eq(conversation.pharmacyId, row.id), isNotNull(conversation.attention))),
    database.select({ n: count() }).from(order).where(and(eq(order.pharmacyId, row.id), eq(order.status, 'new'))),
  ])
  const paid = row.paidUntil && row.paidUntil > new Date()
  const checkout = row.country === 'br' ? env.CHECKOUT_URL_BR : env.CHECKOUT_URL_IT
  const support = env.SUPPORT_WHATSAPP && `https://wa.me/${env.SUPPORT_WHATSAPP}`
  return (
    <div className="panel" lang={t.lang}>
      <aside><Link href="/painel"><Logo /></Link><p className="shop-name">{row.name}</p><PanelNav labels={t.tabs} badges={{ talks: talks!.n, orders: orders!.n }} /><Link className="btn is-line test-link" href="/painel/testar"><FlaskConical aria-hidden /><span>{t.tabs.test}</span></Link></aside>
      <div className="work">
        {!paid && <p className={`plan ${isActive(row) ? '' : 'is-over'}`}><span>{isActive(row) ? t.plan.days(daysLeft(row.trialEndsAt)) : t.plan.over}</span>{checkout ? <a href={`${checkout}${checkout.includes('?') ? '&' : '?'}ref=${row.id}`}>{t.plan.subscribe}</a> : support && <a href={support}>{t.plan.ask}</a>}</p>}
        <main>{children}</main>
      </div>
    </div>
  )
}
