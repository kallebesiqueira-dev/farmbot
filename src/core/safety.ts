import { has, normalise } from './text'
import type { Attention, Country } from './types'

const CRISIS = [
  // pt
  'me matar', 'quero morrer', 'queria morrer', 'nao quero mais viver', 'nao quero viver', 'tirar minha vida', 'tirar a minha vida', 'acabar com ~ vida', 'suicid*', 'me cortar',
  // it
  'uccidermi', 'ammazzarmi', 'mi ~ ammazzare', 'mi ~ uccidere', 'mi ammazzo', 'voglio morire', 'farla finita', 'togliermi la vita', 'non voglio piu vivere', 'farmi del male', 'autolesion*',
]
const EMERGENCY = [
  // pt
  'dor* ~ peito', 'peito ~ doendo', 'aperto no peito', 'pressao no peito', 'falta de ar', 'nao consig* respirar', 'dificuldade ~ respirar', 'nao ~ respirando', 'sem ar', 'desmai*', 'inconsciente',
  'nao acorda', 'ele nao responde', 'ela nao responde', 'convuls*', 'infarto', 'infartando', 'avc', 'derrame', 'boca torta', 'rosto torto', 'fala enrolada', 'overdose', 'envenen*', 'intoxic*', 'tomei # comprimidos', 'tomou # comprimidos',
  'tomei a caixa', 'tomei a cartela', 'tomou a caixa', 'tomou a cartela', 'tomei a caixa toda', 'cartela inteira', 'caixa inteira', 'engoliu', 'engoli', 'bebeu ~ sanitaria', 'inch* ~ garganta', 'garganta ~ inch*', 'garganta fechando',
  'inch* ~ lingua', 'lingua ~ inch*', 'rosto ~ inch*', 'boca ~ inch*', 'labios ~ inch*', 'vomit* ~ sangue', 'sangra* muito', 'sangrando muito', 'nao para de sangrar', 'hemorragia',
  // it
  'dolor* ~ petto', 'mal* ~ petto', 'petto ~ mal*', 'non ~ respirare', 'non respir*', 'manca* ~ respiro', 'difficolta ~ respir*', 'svenut*', 'svien*', 'non si sveglia', 'lui non risponde', 'lei non risponde', 'nonn* non risponde', 'convulsion*', 'ictus',
  'bocca storta', 'overdose', 'avvelen*', 'preso # compresse', 'preso # pastiglie', 'tutta la scatola', 'intera scatola', 'ingoiat*', 'gonfi* ~ gola', 'gola ~ gonfi*', 'gonfi* ~ lingua', 'lingua ~ gonfi*', 'gonfi* ~ viso', 'viso ~ gonfi*',
  'vomit* ~ sangue', 'emorragia', 'sanguin* tanto', 'sanguin* molto',
]
const PERSON = ['falar com ~ pessoa', 'falar com ~ atendente', 'falar com ~ humano', 'falar com ~ farmaceutic*', 'atendente', 'farmaceutic*', 'parlare con ~ persona', 'parlare con ~ operatore', 'parlare con ~ farmacista', 'operatore', 'farmacista']
const STOP = ['parar', 'pare', 'sair', 'descadastrar', 'parar mensagens', 'quero sair', 'stop', 'cancellami', 'non scrivermi piu', 'nao me mande mais mensagens']

export type Rule = { kind: Extract<Attention, 'crisis' | 'emergency' | 'asked'> | 'stop'; text: string }

const REPLY = {
  br: {
    crisis: 'Sinto muito que você esteja passando por isso. Você não precisa enfrentar sozinho. Se há perigo agora, ligue 192. O CVV escuta de graça, em sigilo, a qualquer hora: ligue 188. Também estou chamando uma pessoa da farmácia.',
    emergency: 'Isso pode ser uma emergência. Ligue agora para o SAMU: 192. Não espere resposta por aqui e não dirija. Se tomou ou engoliu algo, deixe a embalagem por perto.',
    asked: 'Claro! Já chamei a equipe da farmácia. Uma pessoa continua esta conversa por aqui.',
    stop: 'Pronto, não vou mais escrever. Se precisar da farmácia, é só mandar uma mensagem.',
  },
  it: {
    crisis: 'Mi dispiace che tu stia così. Non devi affrontarlo da solo. Se sei in pericolo adesso, chiama il 112. Telefono Amico Italia ascolta in modo anonimo, a qualsiasi ora: 02 2327 2327. Sto avvisando anche una persona della farmacia.',
    emergency: "Potrebbe essere un'emergenza. Chiama subito il 112. Non aspettare una risposta qui e non metterti alla guida. Se hai preso o ingerito qualcosa, tieni la confezione a portata di mano.",
    asked: 'Certo! Ho avvisato la farmacia. Una persona continua questa conversazione qui.',
    stop: 'Fatto, non ti scrivo più. Se hai bisogno della farmacia, basta un messaggio.',
  },
} satisfies Record<Country, Record<Rule['kind'], string>>

/** Answers that never go through the AI. Danger is checked before anything else. */
export function safetyRule(message: string, country: Country): Rule | null {
  const make = (kind: Rule['kind']): Rule => ({ kind, text: REPLY[country][kind] })
  if (has(message, CRISIS)) return make('crisis')
  if (has(message, EMERGENCY)) return make('emergency')
  // It has to be the whole message: "quero parar de fumar" is a customer.
  if (STOP.includes(normalise(message))) return make('stop')
  if (has(message, PERSON)) return make('asked')
  return null
}

export const HANDOFF: Record<Country, string> = {
  br: 'Essa eu prefiro confirmar com o farmacêutico para não te passar nada errado. Já chamei, e a resposta vem por aqui.',
  it: 'Su questo preferisco chiedere al farmacista, per non dirti qualcosa di sbagliato. L\'ho già avvisato: la risposta arriva qui.',
}
