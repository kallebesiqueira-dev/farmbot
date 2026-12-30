'use client'
import { MessageCircle, Package, Settings, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function PanelNav({ labels, badges }: { labels: { talks: string; orders: string; products: string; settings: string }; badges: { talks: number; orders: number } }) {
  const path = usePathname()
  const items = [
    { href: '/painel', label: labels.talks, Icon: MessageCircle, badge: badges.talks }, { href: '/painel/pedidos', label: labels.orders, Icon: ShoppingBag, badge: badges.orders },
    { href: '/painel/produtos', label: labels.products, Icon: Package, badge: 0 }, { href: '/painel/ajustes', label: labels.settings, Icon: Settings, badge: 0 },
  ]
  return <nav className="tabs">{items.map(({ href, label, Icon, badge }) => <Link key={href} href={href} aria-current={(href === '/painel' ? path === href : path.startsWith(href)) ? 'page' : undefined}><Icon aria-hidden /><span>{label}</span>{badge > 0 && <b>{badge}</b>}</Link>)}</nav>
}
