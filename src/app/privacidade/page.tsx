import { Door } from '@/components/door'
import { copy } from '@/i18n'
import { visitorCountry } from '@/server/language'

const TEXT = {
  br: ['O que guardamos: os dados da conta, o cadastro da farmácia, as conversas do WhatsApp e os pedidos.', 'Para quê: responder os clientes e entregar os pedidos. Nada é vendido nem usado em publicidade.', 'Quem recebe: a Meta, que entrega as mensagens; a Anthropic, que escreve as respostas; e os serviços onde o sistema e o banco de dados funcionam.', 'Por quanto tempo: as conversas são apagadas depois de 90 dias sem mensagens. Os pedidos ficam enquanto a farmácia tiver conta.', 'Quem decide: a farmácia é a responsável pelos dados dos seus clientes. Para ver, corrigir ou apagar os seus, fale com ela pelo mesmo WhatsApp.'],
  it: ['Cosa conserviamo: i dati dell\'account, le informazioni della farmacia, le conversazioni WhatsApp e gli ordini.', 'Perché: rispondere ai clienti e consegnare gli ordini. Niente viene venduto o usato per pubblicità.', 'Chi li riceve: Meta, che consegna i messaggi; Anthropic, che scrive le risposte; i servizi che ospitano il sistema e il database.', 'Per quanto tempo: le conversazioni si cancellano dopo 90 giorni senza messaggi. Gli ordini restano finché la farmacia ha un account.', 'Chi decide: la farmacia è titolare dei dati dei suoi clienti. Per vedere, correggere o cancellare i tuoi, scrivile sullo stesso WhatsApp.'],
}

export default async function Page() {
  const country = await visitorCountry()
  return <Door><div className="stack"><h1>{copy[country].land.privacy}</h1>{TEXT[country].map((line) => <p key={line}>{line}</p>)}</div></Door>
}
