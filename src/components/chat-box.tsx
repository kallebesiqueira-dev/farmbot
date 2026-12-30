'use client'
import { ArrowUp, RotateCcw, ShoppingBag, UserRoundCheck } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ChatAnswer } from '@/server/chat'
import { Rich } from './rich'

export interface ChatWords { placeholder: string; send: string; restart: string; order: string; confirm: string; attention: string; typing: string; error: string }
type Line = { role: 'customer' | 'shop'; text: string; answer?: ChatAnswer }

export function ChatBox({ url, extra, name, hello, chips = [], words }: { url: string; extra?: object; name: string; hello: string; chips?: string[]; words: ChatWords }) {
  const first: Line = { role: 'shop', text: hello }
  const [lines, setLines] = useState<Line[]>([first])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const round = useRef(0)

  // Scrolls the conversation, never the page.
  useEffect(() => { if (lines.length > 1) box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }) }, [lines, busy])

  const send = async (said: string) => {
    const message = said.trim()
    if (!message || busy) return
    const current = round.current
    const next: Line[] = [...lines, { role: 'customer', text: message }]
    setLines(next); setText(''); setError(''); setBusy(true)
    try {
      const seen = lines.findLast((line) => line.answer)?.answer?.seen ?? []
      const [response] = await Promise.all([
        fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...extra, seen, turns: next.slice(-30).map(({ role, text }) => ({ role, text })) }) }),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ])
      if (current !== round.current) return
      if (!response.ok) throw new Error()
      const answer = await response.json() as ChatAnswer
      setLines([...next, { role: 'shop', text: answer.text, answer }])
    } catch {
      if (current === round.current) { setLines(lines); setText(message); setError(words.error) }
    } finally {
      if (current === round.current) setBusy(false)
    }
  }
  const submit = (event: FormEvent) => { event.preventDefault(); void send(text) }
  const restart = () => { round.current++; setLines([first]); setBusy(false); setError(''); setText('') }

  return (
    <div className="chatbox">
      <header><span className="face" aria-hidden="true">{name.slice(0, 1)}</span><b>{name}</b><button type="button" className="icon" onClick={restart} aria-label={words.restart}><RotateCcw aria-hidden /></button></header>
      <div className="lines" ref={box} role="log" aria-live="polite" tabIndex={0}>
        {lines.map((line, i) => (
          <div key={i} className={`line is-${line.role}`}>
            <p><Rich text={line.text} /></p>
            {line.answer?.order && (
              <div className="ticket">
                <b><ShoppingBag aria-hidden />{words.order}</b>
                {line.answer.order.lines.map((item) => <span key={item.name}>{item.quantity} × {item.name}</span>)}
                <strong>{line.answer.order.total}</strong><em>{words.confirm}</em>
              </div>
            )}
            {line.answer?.attention && <small><UserRoundCheck aria-hidden />{words.attention}</small>}
          </div>
        ))}
        {busy && <p className="dots" aria-label={words.typing}><i /><i /><i /></p>}
      </div>
      {error && <p className="bad" role="alert">{error}</p>}
      {chips.length > 0 && <div className="chips">{chips.map((chip) => <button type="button" key={chip} onClick={() => void send(chip)} disabled={busy}>{chip}</button>)}</div>}
      <form onSubmit={submit}><input value={text} onChange={(event) => setText(event.target.value)} placeholder={words.placeholder} aria-label={words.placeholder} maxLength={1000} autoComplete="off" /><button className="send" aria-label={words.send} disabled={busy || !text.trim()}><ArrowUp aria-hidden /></button></form>
    </div>
  )
}
