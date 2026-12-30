import type { Brain, Call, Step } from './brain'
import { money } from './money'
import { has, keywords } from './text'
import type { Pharmacy, Product } from './types'

/**
 * The website demo without an AI key: fixed sentences and the same tools, rules
 * and price checks as the real assistant. It is labelled as a simulation there.
 */
const WORDS = {
  br: {
    yes: ['sim', 'quero', 'pode separar', 'pode ser', 'vou levar', 'fechado', 'compro', 'separa', 'isso'], pricey: ['caro', 'desconto', 'mais barato', 'barata'],
    delivery: ['entrega*', 'entregam', 'frete', 'levam'], hours: ['horario*', 'abre*', 'fecha*', 'aberto*', 'endereco', 'onde fica'], pay: ['pagar', 'pagamento', 'pix', 'cartao'], hello: ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite'], change: ['troca*', 'devol*'],
    health: ['gravida', 'gestante', 'amament*', 'bebe', 'filho', 'filha', 'alergia', 'dose', 'dor*', 'febre', 'sintoma*'],
  },
  it: {
    yes: ['si', 'lo prendo', 'la prendo', 'va bene', 'ok', 'compro', 'mettila da parte', 'mettilo da parte'], pricey: ['caro', 'cara', 'costa troppo', 'sconto', 'meno'],
    delivery: ['consegn*', 'spedi*'], hours: ['orari*', 'aprite', 'apert*', 'chiud*', 'indirizzo', 'dove siete'], pay: ['pagare', 'pagamento', 'carta', 'contanti'], hello: ['ciao', 'buongiorno', 'buonasera', 'salve'], change: ['cambi*', 'reso', 'restitu*'],
    health: ['incinta', 'gravidanza', 'allatt*', 'neonat*', 'figlio', 'figlia', 'allergi*', 'dose', 'dolor*', 'febbre', 'sintom*'],
  },
}

export class ScriptedBrain implements Brain {
  private said = ''
  private calls = 0
  private current: Product | undefined
  private pending: 'search' | 'order' | 'person' | 'cheaper' = 'search'

  constructor(private pharmacy: Pharmacy, private seen: Product[]) {}

  private it = () => this.pharmacy.country === 'it'
  private pick = (br: string, it: string) => (this.it() ? it : br)
  private say = async (text: string): Promise<Step> => ({ text, calls: [], usage: { input: 0, output: 0 } })
  private use = async (name: string, input: unknown): Promise<Step> => ({ text: '', calls: [{ id: `call-${++this.calls}`, name, input } satisfies Call], usage: { input: 0, output: 0 } })

  start(_system: string, turns: { role: 'user' | 'assistant'; content: string }[]): Promise<Step> {
    this.said = turns.at(-1)?.content.split('\n').at(-1) ?? ''
    const words = WORDS[this.pharmacy.country]
    // The product being talked about is the last one we named.
    this.current = turns.filter((turn) => turn.role === 'assistant').reverse()
      .flatMap((turn) => this.seen.filter((product) => turn.content.includes(`*${product.name}*`))).at(0)
    const { current } = this
    const about = (list: string[]) => has(this.said, list)

    if (about(words.health)) { this.pending = 'person'; return this.use('ask_pharmacist', { reason: this.said }) }
    if (current && about(words.pricey)) { this.pending = 'cheaper'; return this.use('search_products', { query: current.name.split(' ').slice(0, 2).join(' ') }) }
    if (about(words.delivery)) return this.say(`${this.pharmacy.delivery}. ${this.pick('A taxa é', 'Costa')} ${money(this.pharmacy.deliveryFeeCents ?? 0, this.pharmacy.country)}.`)
    if (about(words.hours)) return this.say(`${this.pharmacy.hours}. ${this.pick('Ficamos na', 'Siamo in')} ${this.pharmacy.address}.`)
    if (about(words.pay)) return this.say(`${this.pharmacy.payment}.`)
    if (about(words.change)) return this.say(this.pharmacy.answers[0]!.reply)
    if (current && about(words.yes) && keywords(this.said).length < 4) { this.pending = 'order'; return this.use('create_order', { items: [{ product_id: current.id, quantity: 1 }] }) }
    if (about(words.hello) && keywords(this.said).filter((word) => !['dia', 'tarde', 'noite'].includes(word)).length === 0) {
      return this.say(this.pick(`Oi! Sou a ${this.pharmacy.assistant}, assistente virtual da ${this.pharmacy.name}. O que você procura hoje?`, `Ciao! Sono ${this.pharmacy.assistant}, l'assistente virtuale della ${this.pharmacy.name}. Cosa cerchi oggi?`))
    }
    return this.use('search_products', { query: this.said.slice(0, 120) })
  }

  results(results: { id: string; content: string }[]): Promise<Step> {
    const data = JSON.parse(results[0]!.content) as { products?: { id: string; name: string; price?: string; stance: string; benefits?: string[]; description?: string; sales_notes?: Product['pitch'] }[]; error?: string }
    if (this.pending === 'person') return this.say(this.pick('Isso quem responde é o farmacêutico, para cuidar bem de você. Já chamei e a resposta vem por aqui.', 'A questo risponde il farmacista, per la tua sicurezza. L\'ho già chiamato, la risposta arriva qui.'))
    if (this.pending === 'order') return this.say(data.error ? this.pick('Esse acabou agora há pouco. Quer que eu veja outro parecido?', 'Questo è appena finito. Vuoi che ne cerchi uno simile?') : this.pick('Separado! É só abrir o botão, escolher retirada ou entrega e confirmar. Você paga só quando receber.', 'Fatto! Apri il pulsante, scegli ritiro o consegna e conferma. Paghi solo quando lo ricevi.'))

    const products = data.products ?? []
    if (this.pending === 'cheaper') {
      const objection = this.current?.pitch?.objections[0]
      if (objection) return this.say(objection.answer)
      return this.say(this.pick('Entendo. Esse é o preço que temos hoje. Quer que eu deixe separado e você decide na retirada?', 'Capisco. Questo è il prezzo di oggi. Vuoi che lo metta da parte e decidi al ritiro?'))
    }
    const best = products[0]
    if (!best) return this.say(this.pick('Não encontrei esse por aqui. Me conta para que você precisa, que eu procuro algo que sirva.', 'Questo non lo trovo. Dimmi a cosa ti serve e cerco qualcosa che vada bene.'))
    if (best.stance === 'pharmacist') { this.pending = 'person'; return this.use('ask_pharmacist', { reason: this.said }) }
    if (best.stance === 'inform') return this.say(this.pick(`Temos *${best.name}* por *${best.price}*. ${best.description} Se tiver dúvida sobre o uso, chamo o farmacêutico. Quer que eu separe?`, `Abbiamo *${best.name}* a *${best.price}*. ${best.description}`))
    const reason = best.benefits?.slice(0, 2).map((benefit) => benefit.charAt(0).toLowerCase() + benefit.slice(1)).join(this.pick(' e ', ' e '))
    return this.say(this.pick(`Eu iria de *${best.name}*, por *${best.price}*. Ele ${reason ? `tem duas vantagens: ${reason}` : 'atende bem'}. Quer que eu separe um para você?`, `Ti consiglio *${best.name}*, a *${best.price}*. I punti forti: ${reason}. Vuoi che te ne metta da parte uno?`))
  }

  correct(): Promise<Step> {
    return this.say(this.pick('Me conta um pouco mais do que você procura?', 'Mi dici qualcosa in più su cosa cerchi?'))
  }
}
