import { and, asc, eq, ilike } from 'drizzle-orm'
import { Package, Plus, Search, Sparkles, Upload } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm, Ask, Submit } from '@/components/form'
import { money } from '@/core/money'
import { stance } from '@/core/policy'
import { KINDS } from '@/core/types'
import { db } from '@/db'
import { product } from '@/db/schema'
import { copy } from '@/i18n'
import { requirePharmacy } from '@/server/auth'
import { isUuid } from '@/server/shop'
import { approvePitch, importProducts, loadSamples, preparePitchFor, removeProduct, saveProduct } from '../actions'

type Row = typeof product.$inferSelect
type Shop = Awaited<ReturnType<typeof requirePharmacy>>

export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string; q?: string }> }) {
  const row = await requirePharmacy()
  const t = copy[row.country].products
  const { p, q = '' } = await searchParams
  const database = await db()
  if (p) {
    const [found] = isUuid(p) ? await database.select().from(product).where(and(eq(product.id, p), eq(product.pharmacyId, row.id))) : []
    if (p !== 'novo' && !found) notFound()
    return <Edit shop={row} item={found} />
  }
  const items = await database.select().from(product).where(and(eq(product.pharmacyId, row.id), q ? ilike(product.name, `%${q.replace(/[%_\\]/g, '\\$&')}%`) : undefined)).orderBy(asc(product.name)).limit(300)
  const upload = <details className="upload"><summary className="btn"><Upload aria-hidden />{t.import}</summary><ActionForm action={importProducts}><p>{t.importHelp}</p><input type="file" name="file" accept=".csv,text/csv" required aria-label={t.choose} /><Submit>{t.import}</Submit></ActionForm></details>
  if (!items.length && !q) return <div className="empty"><Package aria-hidden /><h1>{t.empty}</h1><p>{t.emptyText}</p><div className="row"><Link className="btn is-main" href="?p=novo"><Plus aria-hidden />{t.add}</Link>{upload}<form action={loadSamples}><Submit className="btn">{t.samples}</Submit></form></div></div>
  return (
    <div className="page">
      <div className="head"><h1>{copy[row.country].tabs.products}</h1><div className="row">{upload}<Link className="btn is-main" href="?p=novo"><Plus aria-hidden />{t.add}</Link></div></div>
      <form className="find"><Search aria-hidden /><input type="search" name="q" defaultValue={q} placeholder={t.search} aria-label={t.search} /></form>
      {items.length ? <ul className="goods">{items.map((item) => (
        <li key={item.id}><Link href={`?p=${item.id}`} data-off={!item.active || undefined}>
          <i data-stance={stance(item.kind, row.country)} aria-hidden="true" /><b>{item.name}</b><span>{money(item.priceCents, row.country)}</span>
          <small>{t.kinds[item.kind]} · {item.active ? t.stock(item.stock) : t.off}{item.pitch && !item.pitchApproved ? <em>{t.pending}</em> : null}</small>
        </Link></li>
      ))}</ul> : <p className="none">{t.none}</p>}
    </div>
  )
}

function Edit({ shop, item }: { shop: Shop; item: Row | undefined }) {
  const all = copy[shop.country]
  const t = all.products
  const does = item && stance(item.kind, shop.country)
  return (
    <div className="page is-narrow">
      <p><Link href="/painel/produtos">← {all.tabs.products}</Link></p>
      <h1>{item?.name ?? t.add}</h1>
      {does && <p className="stance" data-stance={does}>{t.stance[does]}</p>}
      <ActionForm action={saveProduct} className="fields">
        {item && <input type="hidden" name="id" value={item.id} />}
        <label className="is-wide">{t.name}<input name="name" required maxLength={120} defaultValue={item?.name} /></label>
        <label>{t.kind}<select name="kind" required defaultValue={item?.kind ?? ''}><option value="" disabled />{KINDS.map((kind) => <option key={kind} value={kind}>{t.kinds[kind]}</option>)}</select></label>
        <label>{t.brand}<input name="brand" maxLength={60} defaultValue={item?.brand} /></label>
        <label>{t.price}<input name="price" required inputMode="decimal" defaultValue={item && (item.priceCents / 100).toFixed(2).replace('.', ',')} /></label>
        <label>{t.quantity}<input name="stock" type="number" min={0} required defaultValue={item?.stock ?? 0} /></label>
        <label className="is-wide">{t.description}<textarea name="description" rows={3} maxLength={1000} defaultValue={item?.description} /></label>
        <label className="is-wide">{t.benefits}<textarea name="benefits" rows={3} maxLength={600} defaultValue={item?.benefits.join('\n')} /></label>
        <label>{t.howToUse}<textarea name="howToUse" rows={3} maxLength={600} defaultValue={item?.howToUse} /></label>
        <label>{t.warnings}<textarea name="warnings" rows={3} maxLength={600} defaultValue={item?.warnings} /></label>
        <label className="check is-wide"><input type="checkbox" name="active" defaultChecked={item?.active ?? true} />{t.active}</label>
        <Submit>{t.save}</Submit>
      </ActionForm>
      {item && (
        <section className="pitch"><h2><Sparkles aria-hidden />{t.pitch}</h2>
          {does !== 'sell' ? <p>{t.noPitch}</p> : <>
            <p>{t.pitchText}</p>
            {item.pitch && <div className="pitch-body"><p><span className={item.pitchApproved ? 'tag is-ok' : 'tag'}>{item.pitchApproved ? t.approved : t.pending}</span></p><p>{item.pitch.summary}</p>
              {item.pitch.ask.length > 0 && <><h3>{t.asks}</h3><ul>{item.pitch.ask.map((ask) => <li key={ask}>{ask}</li>)}</ul></>}
              {item.pitch.objections.length > 0 && <><h3>{t.doubts}</h3><dl>{item.pitch.objections.map(({ says, answer }) => <div key={says}><dt>“{says}”</dt><dd>{answer}</dd></div>)}</dl></>}
              <form action={approvePitch}><input type="hidden" name="id" value={item.id} /><Submit className={item.pitchApproved ? 'btn' : 'btn is-main'} name="approve" value={item.pitchApproved ? 'no' : 'yes'}>{item.pitchApproved ? t.unapprove : t.approve}</Submit></form></div>}
            <ActionForm action={preparePitchFor}><input type="hidden" name="id" value={item.id} /><Submit className="btn">{item.pitch ? t.again : t.prepare}</Submit></ActionForm>
          </>}
        </section>
      )}
      {item && <Ask action={removeProduct} id={item.id} question={t.removeAsk} yes={t.remove} no={t.cancel}>{t.remove}</Ask>}
    </div>
  )
}
