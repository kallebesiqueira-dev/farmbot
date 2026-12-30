'use client'
import { MessageCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Copy } from '@/i18n'

interface FacebookSdk {
  init(options: object): void
  login(done: (response: { authResponse?: { code?: string } | null }) => void, options: object): void
}
declare global { interface Window { FB?: FacebookSdk; fbAsyncInit?: () => void } }
interface Session { event: string; wabaId?: string; phoneNumberId?: string }

/** Meta's own window (Embedded Signup). Its code can only be used by our server. */
export function Connect({ appId, configId, version, t, label }: { appId: string; configId: string; version: string; t: Copy['settings']; label: string }) {
  const router = useRouter()
  const session = useRef<Session | null>(null)
  const code = useRef<string | null>(null)
  const sent = useRef(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    // Loaded before the click: a window opened after waiting for a script is blocked by the browser.
    const start = () => { window.FB?.init({ appId, version, xfbml: false, autoLogAppEvents: false }); setReady(true) }
    if (window.FB) { start(); return }
    window.fbAsyncInit = start
    const script = Object.assign(document.createElement('script'), { src: 'https://connect.facebook.net/en_US/sdk.js', async: true, crossOrigin: 'anonymous' })
    document.body.append(script)
  }, [appId, version])

  // The code and the ids arrive apart and in any order.
  const finish = async () => {
    if (sent.current || !code.current || !session.current?.wabaId) return
    sent.current = true
    try {
      const response = await fetch('/api/whatsapp/connect', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code.current, wabaId: session.current.wabaId, phoneNumberId: session.current.phoneNumberId ?? null, keepsApp: session.current.event === 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING' }) })
      if (response.ok) router.refresh()
      else setProblem(response.status === 409 ? t.taken : t.failed)
    } catch { setProblem(t.failed) }
    setBusy(false)
  }

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      let host = ''
      try { host = new URL(event.origin).hostname } catch { return }
      if (host !== 'facebook.com' && !host.endsWith('.facebook.com')) return
      try {
        const data = JSON.parse(String(event.data)) as { type?: string; event?: string; data?: { waba_id?: string; phone_number_id?: string } }
        if (data.type !== 'WA_EMBEDDED_SIGNUP' || !data.event?.startsWith('FINISH')) return
        session.current = { event: data.event, wabaId: data.data?.waba_id, phoneNumberId: data.data?.phone_number_id }
        void finish()
      } catch { /* other messages from the same window */ }
    }
    addEventListener('message', listen)
    return () => removeEventListener('message', listen)
  })

  const open = () => {
    session.current = null; code.current = null; sent.current = false
    setBusy(true); setProblem('')
    window.FB!.login((response) => {
      if (!response.authResponse?.code) { setBusy(false); setProblem(t.cancelled); return }
      code.current = response.authResponse.code
      void finish()
      setTimeout(() => { if (!sent.current) { setBusy(false); setProblem(t.failed) } }, 8000)
    }, { config_id: configId, response_type: 'code', override_default_response_type: true, extras: { setup: {}, featureType: 'whatsapp_business_app_onboarding' } })
  }
  return <div className="connect"><button className="btn is-big" onClick={open} disabled={!ready || busy} aria-busy={busy}><MessageCircle aria-hidden />{busy ? t.connecting : label}</button><p>{t.connectText}</p>{problem && <p className="bad" role="alert">{problem}</p>}</div>
}
