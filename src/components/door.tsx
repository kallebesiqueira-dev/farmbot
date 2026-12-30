import Link from 'next/link'
import type { ReactNode } from 'react'
import { BRAND } from '@/lib/brand'
import { Logo } from './logo'

/** The frame of the pages before the panel. */
export const Door = ({ children }: { children: ReactNode }) => <main className="door"><Link href="/" aria-label={BRAND}><Logo /></Link><div className="door-box">{children}</div></main>
