export type Country = 'br' | 'it'
export type Channel = 'whatsapp' | 'test'

export const KINDS = ['beauty', 'hygiene', 'supplement', 'otc', 'prescription', 'device', 'infant'] as const
export type Kind = (typeof KINDS)[number]

export interface Product {
  id: string
  name: string
  brand: string
  kind: Kind
  priceCents: number
  stock: number
  description: string
  benefits: string[]
  howToUse: string
  warnings: string
  /** Prepared by the AI from this same record, used only after the pharmacy approves it. */
  pitch: Pitch | null
}

export interface Pitch {
  summary: string
  ask: string[]
  objections: { says: string; answer: string }[]
}

export interface Answer { question: string; reply: string }

export interface Pharmacy {
  name: string
  assistant: string
  country: Country
  address: string
  hours: string
  delivery: string
  deliveryFeeCents: number | null
  payment: string
  pharmacist: string
  /** Offers the pharmacy really has today. The only discounts the assistant may mention. */
  offers: string
  answers: Answer[]
}

export interface OrderItem { productId: string; quantity: number }
export interface OrderLink { url: string; totalCents: number; lines: { name: string; quantity: number; totalCents: number }[] }

/** What the seller can reach. One version reads the database, another the sample shop of the website. */
export interface Shop {
  search(query: string): Promise<Product[]>
  byIds(ids: string[]): Promise<Product[]>
  createOrder(items: OrderItem[]): Promise<OrderLink>
}

export interface Turn { role: 'customer' | 'shop'; text: string }

export interface SellerResult {
  text: string
  order: OrderLink | null
  /** Set when a person has to step in. */
  attention: Attention | null
  seen: string[]
  source: 'rules' | 'ai'
  usage: { input: number; output: number }
}
export type Attention = 'crisis' | 'emergency' | 'pharmacist' | 'asked' | 'unsure' | 'media' | 'failed'
