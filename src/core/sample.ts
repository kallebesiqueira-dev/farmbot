import { searchScore } from './text'
import type { Country, OrderItem, OrderLink, Pharmacy, Product, Shop } from './types'

/** The invented pharmacy of the website and of the first login. No real brand appears here. */

type Row = Omit<Product, 'id' | 'pitch'> & { pitch?: Product['pitch'] }
const build = (rows: Row[]): Product[] => rows.map((row, i) => ({ pitch: null, ...row, id: `sample-${i + 1}` }))

export const SAMPLE_PRODUCTS: Record<Country, Product[]> = {
  br: build([
    { name: 'Protetor solar facial toque seco FPS 60', brand: 'Solara', kind: 'beauty', priceCents: 6990, stock: 18, description: 'Protetor solar para o rosto, textura gel-creme, 50 g. Para pele oleosa e mista.', benefits: ['Não deixa a pele brilhando', 'Seca rápido, dá para passar maquiagem por cima', 'Não tem cheiro'], howToUse: 'Passe no rosto e no pescoço 15 minutos antes do sol e reaplique a cada 2 horas.', warnings: 'Uso externo. Evite os olhos.', pitch: { summary: 'Para quem desiste de protetor porque a pele fica oleosa.', ask: ['Sua pele fica brilhando no meio do dia?'], objections: [{ says: 'está caro', answer: 'O tubo tem 50 g e é feito para o rosto, então rende. Se preferir gastar menos, o Diário FPS 30 também protege, só que deixa a pele com mais brilho.' }] } },
    { name: 'Protetor solar diário FPS 30', brand: 'Solara', kind: 'beauty', priceCents: 3990, stock: 25, description: 'Protetor solar em loção para rosto e corpo, 120 ml. Para todos os tipos de pele.', benefits: ['Um só produto para rosto e corpo', 'Espalha fácil'], howToUse: 'Passe 15 minutos antes do sol e reaplique a cada 2 horas.', warnings: 'Uso externo.' },
    { name: 'Hidratante corporal pele seca', brand: 'Aveia Mel', kind: 'beauty', priceCents: 3490, stock: 14, description: 'Creme hidratante com aveia, 400 ml. Para pele seca e áspera.', benefits: ['Deixa a pele macia já no primeiro uso', 'Sem perfume forte'], howToUse: 'Passe depois do banho, com a pele ainda úmida.', warnings: 'Uso externo.' },
    { name: 'Sabonete facial em gel', brand: 'Solara', kind: 'beauty', priceCents: 2890, stock: 9, description: 'Gel de limpeza para o rosto, 150 ml. Para pele oleosa e mista.', benefits: ['Limpa sem repuxar', 'Combina com o protetor toque seco'], howToUse: 'Use de manhã e à noite, com água fria.', warnings: 'Evite os olhos.' },
    { name: 'Vitamina C efervescente', brand: 'Vitalis', kind: 'supplement', priceCents: 2490, stock: 30, description: 'Suplemento de vitamina C, tubo com 10 comprimidos sabor laranja.', benefits: ['Sem açúcar', 'Dissolve em um copo de água'], howToUse: 'Siga a recomendação da embalagem.', warnings: 'Este produto não é um medicamento.' },
    { name: 'Escova dental macia', brand: 'Sorriso Leve', kind: 'hygiene', priceCents: 1290, stock: 40, description: 'Escova de dentes com cerdas macias e cabeça pequena.', benefits: ['Cuida de gengiva sensível', 'Alcança os dentes do fundo'], howToUse: 'Troque a cada 3 meses.', warnings: '' },
    { name: 'Paracetamol 500 mg', brand: 'Genérico', kind: 'otc', priceCents: 990, stock: 50, description: 'Medicamento genérico, caixa com 20 comprimidos. Indicado na bula para dor e febre.', benefits: [], howToUse: 'Leia a bula.', warnings: 'Se persistirem os sintomas, o médico deverá ser consultado.' },
    { name: 'Amoxicilina 500 mg', brand: 'Genérico', kind: 'prescription', priceCents: 2290, stock: 20, description: 'Antibiótico. Venda sob prescrição médica.', benefits: [], howToUse: '', warnings: '' },
    { name: 'Medidor de pressão de braço', brand: 'Pulso', kind: 'device', priceCents: 15990, stock: 5, description: 'Aparelho digital com memória.', benefits: [], howToUse: '', warnings: '' },
  ]),
  it: build([
    { name: 'Crema solare viso tocco asciutto SPF 50', brand: 'Solara', kind: 'beauty', priceCents: 1890, stock: 18, description: 'Protezione solare per il viso, gel-crema, 50 ml. Per pelle mista e grassa.', benefits: ['Non lascia la pelle lucida', 'Si asciuga in fretta, va bene sotto il trucco', 'Senza profumo'], howToUse: 'Applicare su viso e collo 15 minuti prima del sole e ripetere ogni 2 ore.', warnings: 'Uso esterno. Evitare gli occhi.', pitch: { summary: 'Per chi rinuncia alla crema solare perché la pelle diventa lucida.', ask: ['A metà giornata la pelle ti diventa lucida?'], objections: [{ says: 'costa troppo', answer: 'Il tubo è da 50 ml ed è solo per il viso, quindi dura. Se vuoi spendere meno c\'è la Quotidiana SPF 30: protegge, ma lascia la pelle un po\' più lucida.' }] } },
    { name: 'Crema solare quotidiana SPF 30', brand: 'Solara', kind: 'beauty', priceCents: 1190, stock: 25, description: 'Latte solare per viso e corpo, 125 ml. Per tutti i tipi di pelle.', benefits: ['Un solo prodotto per viso e corpo', 'Si spalma facilmente'], howToUse: 'Applicare 15 minuti prima del sole e ripetere ogni 2 ore.', warnings: 'Uso esterno.' },
    { name: 'Crema corpo pelle secca', brand: 'Avena Miele', kind: 'beauty', priceCents: 990, stock: 14, description: 'Crema idratante all\'avena, 400 ml. Per pelle secca e ruvida.', benefits: ['Pelle morbida dal primo uso', 'Profumo leggero'], howToUse: 'Applicare dopo la doccia, sulla pelle ancora umida.', warnings: 'Uso esterno.' },
    { name: 'Gel detergente viso', brand: 'Solara', kind: 'beauty', priceCents: 890, stock: 9, description: 'Gel per la pulizia del viso, 150 ml. Per pelle mista e grassa.', benefits: ['Pulisce senza seccare', 'Va bene con la crema tocco asciutto'], howToUse: 'Usare mattina e sera, con acqua fredda.', warnings: 'Evitare gli occhi.' },
    { name: 'Vitamina C effervescente', brand: 'Vitalis', kind: 'supplement', priceCents: 690, stock: 30, description: 'Integratore di vitamina C, tubo da 20 compresse gusto arancia.', benefits: ['Senza zucchero', 'Si scioglie in un bicchiere d\'acqua'], howToUse: 'Seguire le indicazioni sulla confezione.', warnings: 'Gli integratori non sostituiscono una dieta varia.' },
    { name: 'Spazzolino morbido', brand: 'Sorriso Lieve', kind: 'hygiene', priceCents: 350, stock: 40, description: 'Spazzolino con setole morbide e testina piccola.', benefits: ['Delicato sulle gengive', 'Arriva ai denti in fondo'], howToUse: 'Cambiare ogni 3 mesi.', warnings: '' },
    { name: 'Paracetamolo 500 mg', brand: 'Generico', kind: 'otc', priceCents: 450, stock: 50, description: 'Medicinale generico, 20 compresse.', benefits: [], howToUse: 'Leggere il foglietto illustrativo.', warnings: '' },
    { name: 'Amoxicillina 1 g', brand: 'Generico', kind: 'prescription', priceCents: 650, stock: 20, description: 'Antibiotico. Serve la ricetta.', benefits: [], howToUse: '', warnings: '' },
    { name: 'Misuratore di pressione da braccio', brand: 'Pulso', kind: 'device', priceCents: 4500, stock: 5, description: 'Apparecchio digitale con memoria.', benefits: [], howToUse: '', warnings: '' },
  ]),
}

export const SAMPLE_PHARMACY: Record<Country, Pharmacy> = {
  br: { name: 'Farmácia Aurora', assistant: 'Bia', country: 'br', address: 'Rua de Exemplo, 120, Centro', hours: 'Segunda a sábado, das 8h às 20h', delivery: 'Entrega no bairro no mesmo dia, para pedidos até as 18h', deliveryFeeCents: 500, payment: 'Pix, cartão ou dinheiro, na retirada ou na entrega', pharmacist: 'Farmacêutico de plantão durante todo o horário', offers: '', answers: [{ question: 'Vocês trocam produto?', reply: 'Trocamos em até 7 dias, com a embalagem fechada e a nota.' }] },
  it: { name: 'Farmacia Aurora', assistant: 'Bea', country: 'it', address: 'Via di Esempio 12, Milano', hours: 'Da lunedì a sabato, dalle 8:30 alle 19:30', delivery: 'Consegna in zona in giornata, per ordini entro le 17', deliveryFeeCents: 300, payment: 'Carta o contanti, al ritiro o alla consegna', pharmacist: 'Farmacista presente in tutto l\'orario', offers: '', answers: [{ question: 'Posso cambiare un prodotto?', reply: 'Sì, entro 14 giorni, con la confezione chiusa e lo scontrino.' }] },
}

export const rank = (products: Product[], query: string, limit = 5): Product[] =>
  products
    .map((product) => ({ product, score: searchScore(query, [{ text: `${product.name} ${product.brand}`, weight: 3 }, { text: product.description, weight: 2 }, { text: product.benefits.join(' '), weight: 1 }]) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || Number(b.product.stock > 0) - Number(a.product.stock > 0))
    .slice(0, limit)
    .map(({ product }) => product)

export function orderLines(products: Product[], items: OrderItem[]): OrderLink['lines'] {
  return items.map(({ productId, quantity }) => {
    const product = products.find(({ id }) => id === productId)!
    return { name: product.name, quantity, totalCents: product.priceCents * quantity }
  })
}

/** Nothing is saved: used by the website and by the test chat of the panel. */
export function memoryShop(products: Product[], url: string): Shop {
  return {
    search: async (query) => rank(products, query),
    byIds: async (ids) => products.filter(({ id }) => ids.includes(id)),
    createOrder: async (items) => {
      const lines = orderLines(products, items)
      return { url, lines, totalCents: lines.reduce((sum, line) => sum + line.totalCents, 0) }
    },
  }
}
