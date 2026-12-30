import { BRAND } from '@/lib/brand'

/** A tilted capsule with the tail of a speech bubble. */
export const Mark = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="mark">
    <g transform="rotate(-38 24 24)"><path d="M24 13H14a11 11 0 0 0 0 22h10z" fill="#ff5a36" /><path d="M24 13h10a11 11 0 0 1 0 22H24z" fill="#3357ff" /><path d="M12 18.5h8" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".75" /></g>
    <path d="M9 45c1-5 4-8 9-10l4 5c-4 3-8 5-13 5z" fill="#ff5a36" />
  </svg>
)
export const Logo = () => <span className="logo"><Mark />{BRAND.toLowerCase()}</span>
