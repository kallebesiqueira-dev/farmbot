'use client'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function ScrollEnd({ watch, children }: { watch: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [watch])
  return <div className="lines" ref={box} tabIndex={0}>{children}</div>
}
