'use client'
import { Check, MessageCircle, Smartphone } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Adds data-seen when the element enters the screen. Without motion it is simply there. */
export function Seen({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = box.current
    if (!element || calm() || element.getBoundingClientRect().top < innerHeight) return
    element.dataset.wait = ''
    const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) { element.dataset.seen = ''; observer.disconnect() } }, { rootMargin: '0px 0px -12% 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return <div ref={box} className={className}>{children}</div>
}

/** The two clicks, for the visitor to try. */
export function TwoClicks({ t }: { t: { one: string; two: string; done: string } }) {
  const [step, setStep] = useState(0)
  const label = [t.one, t.two, t.done][step]
  const Icon = [MessageCircle, Smartphone, Check][step]!
  return <button className="clicks" data-step={step} onClick={() => setStep((step + 1) % 3)} aria-live="polite"><span><Icon aria-hidden /></span><b>{label}</b><i aria-hidden="true" /><i aria-hidden="true" /></button>
}

/** Who is answering: try the switch. */
export function Takeover({ t }: { t: { ai: string; you: string } }) {
  const [you, setYou] = useState(false)
  return <button className="takeover" role="switch" aria-checked={you} aria-label={t.you} onClick={() => setYou(!you)}><span data-on={!you}>{t.ai}</span><span data-on={you}>{t.you}</span></button>
}
