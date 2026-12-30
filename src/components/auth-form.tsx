'use client'
import { createAuthClient } from 'better-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import type { Copy } from '@/i18n'

const client = createAuthClient()

export function AuthForm({ mode, t, email }: { mode: 'in' | 'up' | 'forgot' | 'reset'; t: Copy['auth']; email: boolean }) {
  const router = useRouter()
  const token = useSearchParams().get('token')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const get = (name: string) => String(form.get(name) ?? '')
    setBusy(true); setNote(null)
    try {
      if (mode === 'forgot') {
        await client.requestPasswordReset({ email: get('email'), redirectTo: '/redefinir-senha' })
        setNote({ ok: true, text: t.sent })
      } else if (mode === 'reset') {
        const { error } = await client.resetPassword({ newPassword: get('password'), token: token ?? '' })
        if (error) setNote({ ok: false, text: t.failed }); else router.push('/entrar')
      } else {
        const { error } = mode === 'in'
          ? await client.signIn.email({ email: get('email'), password: get('password') })
          : await client.signUp.email({ name: get('name'), email: get('email'), password: get('password'), callbackURL: '/painel' })
        if (error) setNote(error.code === 'EMAIL_NOT_VERIFIED' ? { ok: true, text: t.check } : { ok: false, text: mode === 'in' ? t.wrong : t.failed })
        else if (mode === 'up' && email) setNote({ ok: true, text: t.check })
        else { router.push('/painel'); router.refresh() }
      }
    } catch { setNote({ ok: false, text: t.failed }) } finally { setBusy(false) }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <h1>{t[mode]}</h1>
      {mode === 'forgot' && !email && <p className="bad">{t.off}</p>}
      {mode === 'up' && <label>{t.name}<input name="name" required maxLength={80} autoComplete="name" /></label>}
      {mode !== 'reset' && <label>{t.email}<input name="email" type="email" required autoComplete="email" /></label>}
      {mode !== 'forgot' && <label>{t.password}<input name="password" type="password" required minLength={mode === 'in' ? 1 : 10} maxLength={128} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />{mode !== 'in' && <small>{t.hint}</small>}</label>}
      {note && <p className={note.ok ? 'good' : 'bad'} role="status">{note.text}</p>}
      <button className="btn is-main" disabled={busy}>{{ in: t.in, up: t.up, forgot: t.send, reset: t.save }[mode]}</button>
      <p className="links">{mode === 'in' ? <><Link href="/criar-conta">{t.noAccount}</Link><Link href="/esqueci-senha">{t.forgot}</Link></> : <Link href="/entrar">{t.haveAccount}</Link>}</p>
    </form>
  )
}
