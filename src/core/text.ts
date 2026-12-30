/** Lowercase, no accents, no punctuation, one space between words. */
export const normalise = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

const cache = new Map<string, RegExp>()

/** Whole words. "word*" takes any ending, "~" up to three words in between, "#" a number from 4 up. */
function pattern(phrase: string): RegExp {
  let regex = cache.get(phrase)
  if (!regex) {
    const source = phrase.split(' ').map((word) => {
      if (word === '~') return '(?: [a-z0-9]+){0,3}'
      if (word === '#') return ' (?:[4-9]|[0-9]{2,})'
      return ` ${normalise(word)}${word.endsWith('*') ? '[a-z0-9]*' : ''}`
    })
    regex = new RegExp(`${source.join('')}(?= )`)
    cache.set(phrase, regex)
  }
  return regex
}

export const has = (message: string, phrases: string[]): boolean => {
  const padded = ` ${normalise(message)} `
  return phrases.some((phrase) => pattern(phrase).test(padded))
}

const EMPTY = new Set(('o a os as um uma de da do das dos e em no na para pra por com que se eu me tem voces quero queria preciso algum alguma ' +
  'il lo la i gli le un uno di del della e in per con che mi avete vorrei ho cerco qualcosa bom boa buono buona oi ola ciao').split(' '))

/** The words of a search that say something. */
export const keywords = (text: string): string[] => normalise(text).split(' ').filter((word) => word.length > 2 && !EMPTY.has(word))

export function searchScore(query: string, fields: { text: string; weight: number }[]): number {
  let score = 0
  for (const word of keywords(query)) {
    // Singular and plural, masculine and feminine: compare without the last letters.
    const stem = word.length > 5 ? word.slice(0, -2) : word.length > 4 ? word.slice(0, -1) : word
    for (const { text, weight } of fields) if (` ${normalise(text)}`.includes(` ${stem}`)) { score += weight; break }
  }
  return score
}
