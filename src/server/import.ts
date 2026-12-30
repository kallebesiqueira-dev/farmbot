import { parseMoney } from '@/core/money'
import { normalise } from '@/core/text'
import type { Kind } from '@/core/types'

export interface ImportedProduct { name: string; brand: string; kind: Kind; priceCents: number; stock: number; description: string; benefits: string[]; howToUse: string; warnings: string }

const COLUMNS: Record<keyof ImportedProduct, string[]> = {
  name: ['nome', 'produto', 'prodotto', 'name'], brand: ['marca', 'laboratorio', 'brand'], kind: ['tipo', 'categoria', 'kind'], priceCents: ['preco', 'preco de venda', 'valor', 'prezzo', 'price'],
  stock: ['estoque', 'quantidade', 'qtd', 'giacenza', 'quantita', 'stock'], description: ['descricao', 'descrizione', 'description'], benefits: ['beneficios', 'vantagens', 'benefici', 'vantaggi', 'benefits'],
  howToUse: ['como usar', 'modo de uso', 'come si usa', 'uso'], warnings: ['avisos', 'cuidados', 'avvertenze', 'warnings'],
}
const KINDS: Record<Kind, string[]> = {
  beauty: ['beleza', 'cosmetico', 'cosmeticos', 'dermocosmetico', 'bellezza', 'cosmetica', 'cosmetici', 'beauty'], hygiene: ['higiene', 'igiene', 'perfumaria', 'hygiene'], supplement: ['suplemento', 'suplementos', 'vitamina', 'vitaminas', 'integratore', 'integratori', 'supplement'],
  otc: ['mip', 'sem receita', 'remedio sem receita', 'otc', 'sop', 'senza ricetta', 'farmaco da banco'], prescription: ['com receita', 'receita', 'tarja vermelha', 'tarja preta', 'antibiotico', 'controlado', 'con ricetta', 'ricetta', 'prescription'],
  device: ['aparelho', 'dispositivo', 'dispositivo medico', 'device'], infant: ['formula infantil', 'mamadeira', 'chupeta', 'bico', 'latte artificiale', 'biberon', 'ciuccio', 'infant'],
}

/** Rows of a CSV with quotes, and with comma, semicolon or tab between the cells. */
export function readCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const first = clean.slice(0, clean.search(/\r?\n|$/))
  const separator = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0]!
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]!
    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') { cell += '"'; i++ } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"' && !cell) quoted = true
    else if (char === separator) { rows.at(-1)!.push(cell.trim()); cell = '' }
    else if (char === '\n') { rows.at(-1)!.push(cell.trim()); cell = ''; rows.push([]) }
    else if (char !== '\r') cell += char
  }
  rows.at(-1)!.push(cell.trim())
  return rows.filter((row) => row.some(Boolean))
}

export interface ImportResult { products: ImportedProduct[]; problems: { line: number; reason: 'name' | 'price' | 'kind' | 'repeated' }[]; missing: ('name' | 'price' | 'kind')[] }

/** A product without a clear type is refused: the type decides what the assistant may sell. */
export function readProducts(csv: string, limit = 2000): ImportResult {
  const [header, ...rows] = readCsv(csv)
  const titles = (header ?? []).map(normalise)
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([field, names]) => [field, titles.findIndex((title) => names.includes(title))])) as Record<keyof ImportedProduct, number>
  const missing = ([['name', at.name], ['price', at.priceCents], ['kind', at.kind]] as const).filter(([, index]) => index < 0).map(([field]) => field)
  const result: ImportResult = { products: [], problems: [], missing }
  if (missing.length) return result
  const names = new Set<string>()
  rows.slice(0, limit).forEach((row, i) => {
    const cell = (field: keyof ImportedProduct, max: number) => (at[field] < 0 ? '' : (row[at[field]] ?? '').slice(0, max))
    const problem = (reason: ImportResult['problems'][number]['reason']) => { result.problems.push({ line: i + 2, reason }) }
    const name = cell('name', 120)
    const priceCents = parseMoney(cell('priceCents', 20))
    const wanted = normalise(cell('kind', 40))
    const kind = (Object.keys(KINDS) as Kind[]).find((key) => KINDS[key].includes(wanted))
    if (!name) return problem('name')
    if (!priceCents || priceCents > 100_000_000) return problem('price')
    if (!kind) return problem('kind')
    if (names.has(name.toLowerCase())) return problem('repeated')
    names.add(name.toLowerCase())
    result.products.push({
      name, brand: cell('brand', 60), kind, priceCents, stock: Math.min(1_000_000, Math.max(0, Math.floor(Number(cell('stock', 10).replace(',', '.')) || 0))),
      description: cell('description', 1000), benefits: cell('benefits', 600).split(/[|;\n]/).map((text) => text.trim()).filter(Boolean).slice(0, 8), howToUse: cell('howToUse', 600), warnings: cell('warnings', 600),
    })
  })
  return result
}
