'use client'
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { Result } from '@/app/painel/actions'

export function Submit({ children, className = 'btn is-main', name, value }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus()
  return <button className={className} disabled={pending} aria-busy={pending} name={name} value={value}>{children}</button>
}

/** A form that shows what the server answered. */
export function ActionForm({ action, children, className, resetOnOk = false }: { action: (previous: Result, form: FormData) => Promise<Result>; children: ReactNode; className?: string; resetOnOk?: boolean }) {
  const [state, run] = useActionState(action, null)
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => { if (resetOnOk && state?.ok) form.current?.reset() }, [state, resetOnOk])
  return (
    <form
      ref={form}
      className={className}
      // React clears the fields after every action. Here what was typed stays when something is wrong.
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter)
        startTransition(() => run(data))
      }}
    >
      {children}
      {state?.message && <p className={state.ok ? 'good' : 'bad'} role="status">{state.message}</p>}
    </form>
  )
}

export function Ask({ action, id, question, yes, no, children }: { action: (form: FormData) => Promise<void>; id?: string; question: string; yes: string; no: string; children: ReactNode }) {
  return (
    <details className="ask">
      <summary className="btn is-quiet">{children}</summary>
      <form action={action}><p>{question}</p>{id && <input type="hidden" name="id" value={id} />}<Submit className="btn is-danger">{yes}</Submit><button type="button" className="btn" onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}>{no}</button></form>
    </details>
  )
}
