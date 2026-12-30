import type { NextConfig } from 'next'

const dev = process.env.NODE_ENV === 'development'
// Facebook is only needed for the "connect" button.
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline' https://connect.facebook.net${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline' https://api.fontshare.com", "font-src 'self' https://cdn.fontshare.com", "img-src 'self' data: https://*.facebook.com",
  `connect-src 'self' https://*.facebook.com https://*.facebook.net${dev ? ' ws:' : ''}`, 'frame-src https://*.facebook.com', "frame-ancestors 'none'", "form-action 'self'", "base-uri 'self'", "object-src 'none'",
].join('; ')

export default {
  serverExternalPackages: ['@electric-sql/pglite'],
  outputFileTracingIncludes: { '/**': ['./drizzle/**'] },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  headers: async () => [
    { source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }] },
    // The address of an order is its key: it never goes to another site or a search engine.
    { source: '/pedido/:token', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'X-Robots-Tag', value: 'noindex' }] },
  ],
} satisfies NextConfig
