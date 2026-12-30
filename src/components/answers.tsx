'use client'
import { Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Answer } from '@/core/types'
import type { Copy } from '@/i18n'

export function Answers({ initial, t }: { initial: Answer[]; t: Copy['settings'] }) {
  const next = useRef(initial.length)
  const [rows, setRows] = useState(() => initial.map((answer, key) => ({ key, ...answer })))
  return (
    <div className="answers">
      {rows.map((row) => (
        <div key={row.key}><label>{t.question}<input name="question" defaultValue={row.question} maxLength={200} /></label><label>{t.reply}<textarea name="reply" rows={2} defaultValue={row.reply} maxLength={1000} /></label><button type="button" className="icon" aria-label={`${t.removeAnswer}: ${row.question}`} onClick={() => setRows(rows.filter(({ key }) => key !== row.key))}><X aria-hidden /></button></div>
      ))}
      {rows.length < 40 && <button type="button" className="btn" onClick={() => setRows([...rows, { key: next.current++, question: '', reply: '' }])}><Plus aria-hidden />{t.addAnswer}</button>}
    </div>
  )
}
