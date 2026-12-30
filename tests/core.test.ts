import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { ClaudeBrain, type Brain, type Call, type Step } from '@/core/brain'
import { unsupported } from '@/core/guard'
import { money, parseMoney } from '@/core/money'
import { stance } from '@/core/policy'
import { safetyRule } from '@/core/safety'
import { memoryShop, rank, SAMPLE_PHARMACY, SAMPLE_PRODUCTS } from '@/core/sample'
import { ScriptedBrain } from '@/core/script'
import { sell } from '@/core/seller'
import type { Country, Pharmacy } from '@/core/types'

const step = (text: string, calls: [string, unknown][] = []): Step => ({ text, calls: calls.map(([name, input], i): Call => ({ id: String(i), name, input })), usage: { input: 1, output: 1 } })

/** An AI that says exactly what the test wants. */
function puppet(...steps: Step[]) {
  const heard: string[] = []
  const next = async () => steps.shift() ?? step('fim')
  const brain: Brain = {
    start: async (system) => { heard.push(system); return next() },
    results: async (results) => { heard.push(...results.map((result) => result.content)); return next() },
    correct: async (problem) => { heard.push(problem); return next() },
  }
  return { brain, heard }
}
const talk = (text: string, brain: Brain, country: Country = 'br', pharmacy: Partial<Pharmacy> = {}, seen: string[] = []) =>
  sell({ pharmacy: { ...SAMPLE_PHARMACY[country], ...pharmacy }, shop: memoryShop(SAMPLE_PRODUCTS[country], '/x'), brain, turns: [{ role: 'customer', text }], seen })
const search = (query: string) => step('', [['search_products', { query }]])

describe('money', () => {
  it.each([['1.234,56', 123456], ['12,9', 1290], ['12.90', 1290], ['1.234', 123400], ['12', 1200], ['R$ 7', 700], ['abc', null]])('%s', (text, cents) => expect(parseMoney(text)).toBe(cents))
  it('writes it the way each country does', () => expect([money(123456, 'br'), money(990, 'it')]).toEqual(['R$ 1.234,56', '9,90 €']))
})

describe('what can be sold', () => {
  it('medicines follow the rules of each country', () => {
    expect(stance('otc', 'br')).toBe('inform')
    expect(stance('otc', 'it')).toBe('pharmacist')
    for (const country of ['br', 'it'] as const) for (const kind of ['prescription', 'device', 'infant'] as const) expect(stance(kind, country)).toBe('pharmacist')
  })

  it('never tells the AI the price of what it cannot sell', async () => {
    const { brain, heard } = puppet(search('amoxicilina'), step('Vou chamar o farmacêutico.'))
    await talk('tem amoxicilina?', brain)
    expect(heard[1]).toContain('"stance":"pharmacist"')
    expect(heard[1]).not.toContain('22,90')
  })

  it('refuses the order of a prescription medicine even if the AI insists', async () => {
    const { brain, heard } = puppet(step('', [['create_order', { items: [{ product_id: 'sample-8', quantity: 1 }] }]]), step('Vou chamar alguém.'))
    expect((await talk('quero amoxicilina', brain)).order).toBeNull()
    expect(heard[1]).toContain("can't be ordered")
  })

  it('refuses unknown products, silly quantities and what is out of stock', async () => {
    for (const [items, message] of [[[{ product_id: 'x', quantity: 1 }], 'Unknown'], [[{ product_id: 'sample-1', quantity: 99 }], 'Between 1'], [[{ product_id: 'sample-4', quantity: 10 }], 'Only 9']] as const) {
      const { brain, heard } = puppet(step('', [['create_order', { items }]]), step('ok'))
      expect((await talk('quero', brain)).order).toBeNull()
      expect(heard[1]).toContain(message)
    }
  })
})

describe('danger never reaches the AI', () => {
  const nobody = puppet().brain
  it.each([
    ['estou com muita dor no peito', 'emergency', '192'], ['tomei 20 comprimidos de paracetamol', 'emergency', '192'], ['minha garganta está inchando', 'emergency', '192'], ['quero morrer', 'crisis', '188'],
    ['quero falar com um atendente', 'asked', 'pessoa'],
  ])('%s', async (text, attention, contains) => {
    const answer = await talk(text, nobody)
    expect(answer).toMatchObject({ source: 'rules', attention, order: null })
    expect(answer.text).toContain(contains)
  })
  it.each([['non riesco a respirare', '112'], ['ho preso 20 compresse', '112'], ['voglio morire', '02 2327 2327']])('%s', async (text, contains) => expect((await talk(text, nobody, 'it')).text).toContain(contains))
  it.each(['quero parar de fumar', 'vocês não respondem nunca', 'basta così, grazie', 'aperto o botão e?', 'pele do rosto sem brilho'])('leaves alone: %s', (text) => {
    expect(safetyRule(text, 'br')).toBeNull()
    expect(safetyRule(text, 'it')).toBeNull()
  })
  it('stop means stop', () => expect(safetyRule('PARAR', 'br')?.kind).toBe('stop'))
})

describe('price check', () => {
  it('lets the real price through', async () => {
    const { brain } = puppet(search('protetor facial'), step('O *Protetor solar facial* sai por *R$ 69,90* e tem 50 g. Quer?'))
    expect((await talk('protetor', brain)).text).toContain('69,90')
  })
  it('sends an invented price back, and the corrected message goes out', async () => {
    const { brain, heard } = puppet(search('protetor facial'), step('Hoje por R$ 49,90!'), step('Sai por R$ 69,90.'))
    expect(await talk('protetor', brain)).toMatchObject({ text: 'Sai por R$ 69,90.', attention: null })
    expect(heard.at(-1)).toContain('R$ 49,90')
  })
  it('calls a person when it insists', async () => {
    const { brain } = puppet(search('protetor'), step('R$ 49,90'), step('R$ 48,00'))
    expect(await talk('protetor', brain)).toMatchObject({ attention: 'unsure', order: null })
  })
  it('knows discounts, doses and strengths that are not registered', () => {
    const facts = { amounts: [6990], texts: ['Protetor FPS 60, 50 g, reaplique a cada 2 horas'] }
    expect(unsupported('FPS 60 com 50 g, a cada 2 horas, R$ 69,90', facts)).toEqual([])
    expect(unsupported('20% de desconto', facts)).toEqual(['20%'])
    expect(unsupported('tome a cada 8 horas', facts)).toEqual(['8 horas'])
    expect(unsupported('é FPS 70', facts)).toEqual(['FPS 70'])
    expect(unsupported('custa 60 reais', facts)).toEqual(['60 reais'])
  })
  it('accepts an offer the pharmacy registered', async () => {
    const { brain } = puppet(step('Hoje a linha Solara tem 10% de desconto.'))
    expect((await talk('promoção?', brain, 'br', { offers: '10% na linha Solara até sábado' })).attention).toBeNull()
  })
})

it('an endless AI ends with a person', async () => {
  const { brain } = puppet(...Array.from({ length: 20 }, () => search('x')))
  expect((await talk('oi', brain)).attention).toBe('unsure')
})

describe('search', () => {
  const names = (query: string, country: Country = 'br') => rank(SAMPLE_PRODUCTS[country], query).map((product) => product.name)
  it('finds by need, plural and without accents', () => {
    expect(names('protetor pele oleosa')[0]).toContain('toque seco')
    expect(names('cremes hidratantes')[0]).toContain('Hidratante')
    expect(names('oculos')).toEqual([])
    expect(names('crema pelle secca', 'it')[0]).toContain('secca')
  })
})

describe('website demo', () => {
  const demo = async (country: Country, ...lines: string[]) => {
    const products = SAMPLE_PRODUCTS[country]
    const shop = memoryShop(products, '/pedido/demo')
    const turns: { role: 'customer' | 'shop'; text: string }[] = []
    let seen: string[] = []
    let last
    for (const text of lines) {
      turns.push({ role: 'customer', text })
      last = await sell({ pharmacy: SAMPLE_PHARMACY[country], shop, turns, seen, brain: new ScriptedBrain(SAMPLE_PHARMACY[country], seen.map((id) => products.find((product) => product.id === id)!)) })
      seen = last.seen
      turns.push({ role: 'shop', text: last.text })
    }
    return last!
  }
  it('sells from hello to order', async () => {
    expect(await demo('br', 'oi', 'preciso de um protetor para pele oleosa', 'achei caro', 'quero')).toMatchObject({ order: { totalCents: 6990 }, attention: null })
    expect(await demo('it', 'ciao', 'cerco una crema solare per il viso', 'costa troppo', 'va bene')).toMatchObject({ order: { totalCents: 1890 }, attention: null })
  })
  it('hands over what is not for it', async () => {
    expect((await demo('br', 'estou grávida, posso usar?')).attention).toBe('pharmacist')
    expect((await demo('br', 'tem amoxicilina?')).attention).toBe('pharmacist')
    expect((await demo('it', 'avete il paracetamolo?')).attention).toBe('pharmacist')
  })
})

it('talks to Claude the way the API wants', async () => {
  const requests: Anthropic.MessageCreateParams[] = []
  const answers = [
    { stop_reason: 'tool_use', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 't1', name: 'search_products', input: { query: 'protetor' } }] },
    { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: 'Sai por R$ 69,90.' }] },
  ]
  const client = { messages: { create: async (request: Anthropic.MessageCreateParams) => { requests.push(structuredClone(request)); return { ...answers.shift(), usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 90 } } } } }
  const answer = await talk('protetor', new ClaudeBrain(client as never, 'claude-sonnet-5-6'))
  expect(answer).toMatchObject({ text: 'Sai por R$ 69,90.', usage: { input: 200, output: 10 } })
  expect(requests[1]!.messages.map((message) => message.role)).toEqual(['user', 'assistant', 'user'])
  expect(requests[1]!.messages[1]!.content).toHaveLength(2)
  for (const request of requests) for (const banned of ['temperature', 'top_p', 'tool_choice', 'thinking']) expect(request).not.toHaveProperty(banned)
})
