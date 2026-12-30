import './globals.css'
import './site.css'
import type { Metadata, Viewport } from 'next'
import { copy } from '@/i18n'
import { env } from '@/env'
import { BRAND } from '@/lib/brand'
import { visitorCountry } from '@/server/language'

// Served by Fontshare: the licence of Satoshi does not allow the file in a public repository.
const SATOSHI = 'https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap'

export async function generateMetadata(): Promise<Metadata> {
  const { land } = copy[await visitorCountry()]
  return { metadataBase: new URL(env.APP_URL), title: { default: `${BRAND}: ${land.title.join(' ')}`, template: `%s | ${BRAND}` }, description: land.lead, openGraph: { siteName: BRAND, images: ['/og.png'] } }
}
export const viewport: Viewport = { themeColor: '#f5f6fb', width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content' }

export default async function Layout({ children }: { children: React.ReactNode }) {
  return <html lang={copy[await visitorCountry()].lang}><head><link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" /><link rel="stylesheet" href={SATOSHI} precedence="default" /></head><body>{children}</body></html>
}
