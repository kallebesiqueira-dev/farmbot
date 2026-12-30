import { ArrowDown, ArrowRight, Check, Hand } from 'lucide-react'
import Link from 'next/link'
import { ChatBox } from '@/components/chat-box'
import { Logo } from '@/components/logo'
import { Seen, Takeover, TwoClicks } from '@/components/play'
import { SAMPLE_PHARMACY } from '@/core/sample'
import { copy } from '@/i18n'
import { BRAND, REPO } from '@/lib/brand'
import { visitorCountry } from '@/server/language'
import { chooseCountry } from './language'

export default async function Page() {
  const country = await visitorCountry()
  const t = copy[country]
  const l = t.land
  const { assistant, name } = SAMPLE_PHARMACY[country]
  const hello = country === 'br' ? `Oi! Sou a ${assistant}, assistente virtual da ${name}. O que você procura hoje?` : `Ciao! Sono ${assistant}, l'assistente virtuale della ${name}. Cosa cerchi oggi?`
  return (
    <div className="land">
      <header className="top">
        <Link href="/" aria-label={BRAND}><Logo /></Link>
        <nav><a href="#como">{l.nav.how}</a><a href="#limites">{l.nav.limits}</a></nav>
        <form action={chooseCountry}><button name="country" value={country === 'br' ? 'it' : 'br'}>{l.nav.other}</button></form>
        <Link className="enter" href="/entrar">{l.nav.enter}</Link><Link className="btn is-main" href="/criar-conta">{l.nav.start}</Link>
      </header>
      <main>
        <section className="hero">
          <p className="hero-tag">{l.tag}</p>
          <h1><span>{l.title[0]}</span> <span>{l.title[1]} <i className="typing-pill" aria-hidden="true"><b /><b /><b /></i> {l.title[2]}</span></h1>
          <p className="hero-lead">{l.lead}</p>
          <div className="hero-cta"><Link className="btn is-main is-big" href="/criar-conta">{l.cta}<ArrowRight aria-hidden /></Link><a className="btn is-big is-glass" href="#demo">{l.see}<ArrowDown aria-hidden /></a></div>
          <div className="stage" id="demo">
            <div className="half is-left" aria-hidden="true" /><div className="half is-right" aria-hidden="true" />
            <div className="stage-chat"><h2 className="sr">{l.demo.title}</h2><ChatBox key={country} url="/api/demo" extra={{ country }} name={assistant} hello={hello} chips={l.demo.chips} words={{ ...t.chat, error: t.error.generic }} /></div>
          </div>
          <p className="hero-note">{l.demo.text}</p>
        </section>

        <section className="night" id="como">
          <div className="night-head"><h2>{l.night.title}</h2><p>{l.night.text}</p></div>
          <ol>{l.night.events.map(([time, title, text], i) => <li key={title}><Seen className="event"><time>{time}</time><h3>{title}</h3><p data-side={i === 0 ? 'customer' : 'shop'}>{text}</p></Seen></li>)}</ol>
        </section>

        <section className="duo">
          <Seen className="tile is-click"><h2>{l.click.title}</h2><p>{l.click.text}</p><TwoClicks t={l.click} /></Seen>
          <Seen className="tile is-take"><h2>{l.take.title}</h2><p>{l.take.text}</p><Takeover t={l.take} /></Seen>
        </section>

        <section className="halves" id="limites">
          <Seen className="half-card is-yes"><h2>{l.halves.yes}</h2><ul>{l.halves.yesList.map((item) => <li key={item}><Check aria-hidden />{item}</li>)}</ul></Seen>
          <Seen className="half-card is-no"><h2>{l.halves.no}</h2><ul>{l.halves.noList.map((item) => <li key={item}><Hand aria-hidden />{item}</li>)}</ul></Seen>
        </section>

        <section className="end"><i className="typing-pill" aria-hidden="true"><b /><b /><b /></i><h2>{l.end}</h2><p>{l.endText}</p><Link className="btn is-main is-big" href="/criar-conta">{l.cta}<ArrowRight aria-hidden /></Link></section>
      </main>
      <footer className="foot"><Logo /><p>{l.foot}</p><nav><a href={REPO}>{l.code}</a><Link href="/privacidade">{l.privacy}</Link></nav></footer>
    </div>
  )
}
