import type { Country } from '@/core/types'

const br = {
  lang: 'pt-BR',
  land: {
    nav: { how: 'Como funciona', limits: 'Limites', enter: 'Entrar', start: 'Testar grátis', other: 'Italiano' },
    tag: 'Feito para farmácias', title: ['Sua farmácia vende', 'enquanto', 'conversa'], lead: 'Um assistente com IA no WhatsApp que entende o cliente, explica o produto e entrega o pedido pronto para separar.',
    cta: 'Testar 7 dias grátis', see: 'Conversar agora',
    demo: { title: 'Fale com a Bia', text: 'Demonstração com frases prontas e as mesmas regras do produto, onde quem escreve é a IA.', chips: ['Preciso de um protetor para pele oleosa', 'Achei caro', 'Quero', 'Vocês entregam?', 'Estou grávida, posso usar?', 'Tem amoxicilina?'] },
    night: { title: 'Nove da noite. Balcão fechado.', text: 'O cliente não espera até amanhã. O Farmbot responde agora.', events: [['21:04', 'Cliente pergunta', 'Tem algo pra mão ressecada?'], ['21:04', 'Farmbot entende', 'É para o dia a dia ou a pele chega a descascar?'], ['21:05', 'Explica e recomenda', 'Hidratante com aveia, 400 ml, sem perfume forte.'], ['21:06', 'Pedido pronto', 'Retirada amanhã cedo, pago no balcão.']] },
    click: { title: 'Dois cliques e ele atende.', text: 'Conecte o WhatsApp Business que você já usa. O número continua no seu celular.', one: 'Conectar WhatsApp', two: 'Confirmar no celular', done: 'Conectado' },
    halves: { yes: 'Ele vende', yesList: ['Pergunta antes de oferecer', 'Explica com palavras simples', 'Responde a "está caro" sem inventar desconto', 'Monta retirada ou entrega'], no: 'Ele sabe parar', noList: ['Todo preço é conferido antes de sair', 'Remédio com receita vai para o farmacêutico', 'Não dá dose nem diagnóstico', 'Sinal de emergência recebe o número certo na hora'] },
    take: { title: 'Você entra quando quiser.', text: 'Respondeu pelo celular? A IA silencia na mesma hora. Devolveu a conversa? Ela continua de onde parou.', ai: 'IA atendendo', you: 'Você atendendo' },
    end: 'O próximo cliente já está digitando.', endText: 'Sete dias com os seus produtos. Sem cartão.',
    foot: 'Não substitui o farmacêutico. Cada farmácia responde pelos produtos e pelas informações que cadastra.', code: 'Código no GitHub', privacy: 'Privacidade',
  },
  auth: {
    in: 'Entrar', up: 'Criar conta', forgot: 'Esqueci a senha', reset: 'Nova senha', name: 'Seu nome', email: 'E-mail', password: 'Senha', hint: 'Pelo menos 10 caracteres', send: 'Enviar o link', save: 'Salvar a senha',
    haveAccount: 'Já tenho conta', noAccount: 'Ainda não tenho conta', wrong: 'E-mail ou senha não conferem.', failed: 'Não deu certo. Confira os dados e tente de novo.', sent: 'Se este e-mail tem conta, o link chega em instantes.', check: 'Quase lá: confirme o e-mail que acabamos de enviar.', off: 'O envio de e-mail ainda não está ligado. Fale com o suporte.',
    startTitle: 'Qual é a farmácia?', pharmacy: 'Nome da farmácia', country: 'País', go: 'Continuar', out: 'Sair',
  },
  tabs: { talks: 'Conversas', orders: 'Pedidos', products: 'Produtos', settings: 'Ajustes', test: 'Testar o assistente' },
  plan: { days: (n: number) => (n === 1 ? 'Último dia de teste' : `${n} dias de teste`), over: 'O teste terminou. O assistente parou de responder.', subscribe: 'Assinar', ask: 'Falar com o suporte' },
  talks: {
    empty: 'Nenhuma conversa ainda', emptyText: 'Quando um cliente escrever, a conversa aparece aqui.', pick: 'Escolha uma conversa', ai: 'IA atendendo', person: 'Você atendendo', take: 'Assumir', giveBack: 'Devolver para a IA', write: 'Escreva como a farmácia', send: 'Enviar', failed: 'Não enviada', button: 'Com botão do pedido', back: 'Voltar',
    attention: { crisis: 'Precisa de alguém agora', emergency: 'Possível emergência', pharmacist: 'Pergunta para o farmacêutico', asked: 'Pediu uma pessoa', unsure: 'A IA não teve certeza', media: 'Mandou foto ou áudio', failed: 'A mensagem não saiu' },
  },
  order: {
    empty: 'Nenhum pedido ainda', emptyText: 'Os pedidos confirmados pelos clientes chegam aqui.', status: { draft: 'Aberto', new: 'Novo', accepted: 'Aceito', done: 'Entregue', refused: 'Recusado' }, accept: 'Aceitar', refuse: 'Recusar', finish: 'Marcar como entregue', pickup: 'Retirada', delivery: 'Entrega', pay: { pix: 'Pix', card: 'Cartão', cash: 'Dinheiro' }, fee: 'Taxa de entrega', total: 'Total',
    news: { pickup: (n: number) => `Pedido ${n} aceito! Já estamos separando. Você pode retirar na farmácia.`, delivery: (n: number) => `Pedido ${n} aceito! Já estamos separando para entregar.`, refused: (n: number) => `Não conseguimos atender o pedido ${n}. Desculpe! Se quiser, me conta o que você precisa que eu procuro outra opção.` },
    page: { title: 'Seu pedido', how: 'Como você quer receber?', name: 'Seu nome', address: 'Endereço com número e bairro', pay: 'Como vai pagar?', payText: 'Você paga só quando receber.', note: 'Observação (opcional)', adult: 'Tenho 18 anos ou mais', confirm: 'Confirmar pedido', done: 'Pedido enviado!', doneText: 'A farmácia vai conferir e avisar você pelo WhatsApp.', gone: 'Este pedido não está mais aberto', goneText: 'Volte ao WhatsApp e peça de novo. É rápido.', stock: 'Um dos produtos acabou agora. Volte ao WhatsApp para trocar.', wrong: 'Confira os dados marcados.', noDelivery: 'Esta farmácia não faz entrega.', medicine: 'Há um medicamento no pedido. Leia a bula e, em caso de dúvida, fale com o farmacêutico.' },
  },
  products: {
    empty: 'Coloque o primeiro produto', emptyText: 'O assistente só vende o que está aqui.', add: 'Novo produto', import: 'Subir planilha', samples: 'Usar exemplos', importHelp: 'Arquivo CSV com as colunas nome, preço e tipo. Se quiser: estoque, marca, descrição, benefícios, como usar, avisos.', choose: 'Escolher arquivo', search: 'Procurar produto', none: 'Nenhum produto com esse nome.', off: 'Fora de venda', stock: (n: number) => (n ? `${n} em estoque` : 'Esgotado'),
    name: 'Nome', brand: 'Marca', kind: 'Tipo', price: 'Preço', quantity: 'Estoque', description: 'Descrição', benefits: 'Benefícios, um por linha', howToUse: 'Como usar', warnings: 'Avisos', active: 'À venda', save: 'Salvar', remove: 'Excluir', removeAsk: 'Excluir este produto?', cancel: 'Cancelar',
    kinds: { beauty: 'Beleza e pele', hygiene: 'Higiene', supplement: 'Suplemento', otc: 'Remédio sem receita', prescription: 'Remédio com receita', device: 'Aparelho médico', infant: 'Fórmula, mamadeira ou chupeta' },
    stance: { sell: 'A IA recomenda e vende', inform: 'A IA explica e anota o pedido, sem empurrar', pharmacist: 'A IA não vende: chama o farmacêutico' },
    pitch: 'Como vender', pitchText: 'A IA lê só o que está cadastrado e prepara as respostas. Nada é usado antes de você aprovar.', prepare: 'Preparar com IA', again: 'Preparar de novo', approve: 'Aprovar', unapprove: 'Parar de usar', approved: 'Aprovado', pending: 'Falta aprovar', asks: 'O que perguntar', doubts: 'Dúvidas comuns', noPitch: 'Só para produtos que a IA pode recomendar.',
    columns: { name: 'nome', price: 'preço', kind: 'tipo', repeated: 'repetido' }, missing: (fields: string) => `Faltam as colunas: ${fields}.`, imported: (ok: number, bad: number, list: string) => `${ok} ${ok === 1 ? 'produto salvo' : 'produtos salvos'}.${bad ? ` ${bad} ${bad === 1 ? 'linha' : 'linhas'} com problema: ${list}${bad > 5 ? '…' : ''}` : ''}`,
  },
  settings: {
    line: 'WhatsApp', connect: 'Conectar WhatsApp', connecting: 'Conectando…', connectText: 'Você confirma numa janela da Meta. O WhatsApp Business continua no seu celular.', connected: 'Conectado', off: 'Desconectado', reconnect: 'Conectar de novo', disconnect: 'Desconectar', disconnectAsk: 'O assistente para de responder. Desconectar?', setup: 'A conexão com a Meta ainda não foi configurada neste servidor.', billing: 'As mensagens são cobradas pela Meta, direto da farmácia.', failed: 'A conexão não terminou. Tente de novo.', taken: 'Este número já está em outra conta.', cancelled: 'Você fechou a janela antes de terminar.',
    assistant: 'Assistente', aiOn: 'Responder clientes', assistantName: 'Nome do assistente', pharmacy: 'Farmácia', name: 'Nome', address: 'Endereço', hours: 'Horário', delivery: 'Entrega: onde e em quanto tempo', fee: 'Taxa de entrega (vazio = não entrega)', payment: 'Formas de pagamento', pharmacist: 'Farmacêutico', offers: 'Ofertas de hoje', offersHelp: 'Os únicos descontos que o assistente pode citar.',
    answers: 'Respostas prontas', answersHelp: 'Para as perguntas que sempre voltam.', question: 'Pergunta', reply: 'Resposta', addAnswer: 'Nova resposta', removeAnswer: 'Tirar', save: 'Salvar', saved: 'Salvo.',
  },
  chat: { placeholder: 'Escreva uma mensagem', send: 'Enviar', restart: 'Recomeçar', order: 'Pedido montado', confirm: 'Confirmar pedido', attention: 'A farmácia foi avisada', test: 'Aqui é a IA de verdade com os seus produtos. Nenhum cliente recebe.', scripted: 'Sem chave de IA: respostas de demonstração.', typing: 'Escrevendo' },
  error: { invalid: 'Confira os dados e tente de novo.', offline: 'O WhatsApp está desconectado.', window: 'Passaram 24 horas desde a última mensagem do cliente. O WhatsApp só deixa responder depois que ele escrever.', send: 'A mensagem não saiu. Tente de novo.', product: 'Confira nome, tipo e preço.', repeated: 'Já existe um produto com esse nome.', file: 'Escolha um arquivo CSV de até 2 MB.', ai: 'A IA ainda não está ligada neste servidor.', plan: 'O período de teste terminou.', slow: 'Muitos pedidos seguidos. Espere um minuto.', pitch: 'A IA não conseguiu preparar. Complete a descrição e tente de novo.', fee: 'A taxa de entrega precisa ser um valor.', generic: 'Algo falhou. Tente de novo.' },
}

const it: typeof br = {
  lang: 'it',
  land: {
    nav: { how: 'Come funziona', limits: 'Limiti', enter: 'Accedi', start: 'Prova gratis', other: 'Português' },
    tag: 'Fatto per le farmacie', title: ['La tua farmacia vende', 'mentre', 'conversa'], lead: 'Un assistente con IA su WhatsApp che capisce il cliente, spiega il prodotto e ti consegna l\'ordine pronto da preparare.',
    cta: 'Prova 7 giorni gratis', see: 'Scrivigli adesso',
    demo: { title: 'Scrivi a Bea', text: 'Demo con frasi pronte e le stesse regole del prodotto, dove scrive l\'IA.', chips: ['Cerco una crema solare per il viso', 'Costa troppo', 'Va bene', 'Consegnate a casa?', 'Sono incinta, posso usarla?', 'Avete il paracetamolo?'] },
    night: { title: 'Le nove di sera. Banco chiuso.', text: 'Il cliente non aspetta domani. Farmbot risponde adesso.', events: [['21:04', 'Il cliente chiede', 'Avete qualcosa per le mani secche?'], ['21:04', 'Farmbot capisce', 'È per tutti i giorni o la pelle si spella?'], ['21:05', 'Spiega e consiglia', 'Crema all\'avena, 400 ml, profumo leggero.'], ['21:06', 'Ordine pronto', 'Ritiro domattina, si paga al banco.']] },
    click: { title: 'Due clic e risponde.', text: 'Collega il WhatsApp Business che usi già. Il numero resta sul tuo telefono.', one: 'Collega WhatsApp', two: 'Conferma dal telefono', done: 'Collegato' },
    halves: { yes: 'Sa vendere', yesList: ['Chiede prima di proporre', 'Spiega con parole semplici', 'Risponde a "costa troppo" senza inventare sconti', 'Prepara ritiro o consegna'], no: 'Sa fermarsi', noList: ['Ogni prezzo è controllato prima di partire', 'I farmaci passano al farmacista', 'Non dà dosi né diagnosi', 'Se è un\'emergenza, dà subito il numero giusto'] },
    take: { title: 'Entri quando vuoi.', text: 'Hai risposto dal telefono? L\'IA tace subito. Le ridai la conversazione? Riprende da lì.', ai: 'Risponde l\'IA', you: 'Rispondi tu' },
    end: 'Il prossimo cliente sta già scrivendo.', endText: 'Sette giorni con i tuoi prodotti. Senza carta.',
    foot: 'Non sostituisce il farmacista. Ogni farmacia risponde dei prodotti e delle informazioni che inserisce.', code: 'Codice su GitHub', privacy: 'Privacy',
  },
  auth: {
    in: 'Accedi', up: 'Crea account', forgot: 'Password dimenticata', reset: 'Nuova password', name: 'Il tuo nome', email: 'Email', password: 'Password', hint: 'Almeno 10 caratteri', send: 'Invia il link', save: 'Salva la password',
    haveAccount: 'Ho già un account', noAccount: 'Non ho ancora un account', wrong: 'Email o password non corrette.', failed: 'Non ha funzionato. Controlla i dati e riprova.', sent: 'Se questa email ha un account, il link arriva tra poco.', check: 'Ci siamo quasi: conferma l\'email che ti abbiamo appena inviato.', off: 'L\'invio di email non è ancora attivo. Contatta l\'assistenza.',
    startTitle: 'Qual è la farmacia?', pharmacy: 'Nome della farmacia', country: 'Paese', go: 'Continua', out: 'Esci',
  },
  tabs: { talks: 'Conversazioni', orders: 'Ordini', products: 'Prodotti', settings: 'Impostazioni', test: 'Prova l\'assistente' },
  plan: { days: (n) => (n === 1 ? 'Ultimo giorno di prova' : `${n} giorni di prova`), over: 'La prova è finita. L\'assistente non risponde più.', subscribe: 'Abbonati', ask: 'Scrivi all\'assistenza' },
  talks: {
    empty: 'Ancora nessuna conversazione', emptyText: 'Quando un cliente scrive, la conversazione appare qui.', pick: 'Scegli una conversazione', ai: 'Risponde l\'IA', person: 'Rispondi tu', take: 'Rispondo io', giveBack: 'Ridai all\'IA', write: 'Scrivi come farmacia', send: 'Invia', failed: 'Non inviato', button: 'Con pulsante dell\'ordine', back: 'Indietro',
    attention: { crisis: 'Serve qualcuno adesso', emergency: 'Possibile emergenza', pharmacist: 'Domanda per il farmacista', asked: 'Ha chiesto una persona', unsure: 'L\'IA non era sicura', media: 'Ha mandato foto o audio', failed: 'Il messaggio non è partito' },
  },
  order: {
    empty: 'Ancora nessun ordine', emptyText: 'Gli ordini confermati dai clienti arrivano qui.', status: { draft: 'Aperto', new: 'Nuovo', accepted: 'Accettato', done: 'Consegnato', refused: 'Rifiutato' }, accept: 'Accetta', refuse: 'Rifiuta', finish: 'Segna come consegnato', pickup: 'Ritiro', delivery: 'Consegna', pay: { pix: 'Pix', card: 'Carta', cash: 'Contanti' }, fee: 'Costo di consegna', total: 'Totale',
    news: { pickup: (n) => `Ordine ${n} accettato! Lo stiamo preparando. Puoi ritirarlo in farmacia.`, delivery: (n) => `Ordine ${n} accettato! Lo stiamo preparando per la consegna.`, refused: (n) => `Non riusciamo a preparare l'ordine ${n}. Ci dispiace! Se vuoi, dimmi cosa ti serve e cerco un'altra soluzione.` },
    page: { title: 'Il tuo ordine', how: 'Come vuoi riceverlo?', name: 'Il tuo nome', address: 'Indirizzo con numero e città', pay: 'Come paghi?', payText: 'Paghi solo quando lo ricevi.', note: 'Nota (facoltativa)', adult: 'Ho almeno 18 anni', confirm: 'Conferma ordine', done: 'Ordine inviato!', doneText: 'La farmacia lo controlla e ti avvisa su WhatsApp.', gone: 'Questo ordine non è più aperto', goneText: 'Torna su WhatsApp e chiedilo di nuovo. Ci vuole poco.', stock: 'Un prodotto è appena finito. Torna su WhatsApp per cambiarlo.', wrong: 'Controlla i dati segnati.', noDelivery: 'Questa farmacia non fa consegne.', medicine: 'Nell\'ordine c\'è un medicinale. Leggi il foglietto e, in caso di dubbio, chiedi al farmacista.' },
  },
  products: {
    empty: 'Aggiungi il primo prodotto', emptyText: 'L\'assistente vende solo quello che c\'è qui.', add: 'Nuovo prodotto', import: 'Carica un file', samples: 'Usa gli esempi', importHelp: 'File CSV con le colonne nome, prezzo e tipo. Se vuoi: giacenza, marca, descrizione, vantaggi, come si usa, avvertenze.', choose: 'Scegli il file', search: 'Cerca un prodotto', none: 'Nessun prodotto con questo nome.', off: 'Non in vendita', stock: (n) => (n ? `${n} disponibili` : 'Esaurito'),
    name: 'Nome', brand: 'Marca', kind: 'Tipo', price: 'Prezzo', quantity: 'Giacenza', description: 'Descrizione', benefits: 'Vantaggi, uno per riga', howToUse: 'Come si usa', warnings: 'Avvertenze', active: 'In vendita', save: 'Salva', remove: 'Elimina', removeAsk: 'Eliminare questo prodotto?', cancel: 'Annulla',
    kinds: { beauty: 'Bellezza e pelle', hygiene: 'Igiene', supplement: 'Integratore', otc: 'Farmaco senza ricetta', prescription: 'Farmaco con ricetta', device: 'Dispositivo medico', infant: 'Latte artificiale, biberon o ciuccio' },
    stance: { sell: 'L\'IA lo consiglia e lo vende', inform: 'L\'IA lo spiega e prende l\'ordine, senza spingerlo', pharmacist: 'L\'IA non lo vende: chiama il farmacista' },
    pitch: 'Come venderlo', pitchText: 'L\'IA legge solo quello che hai inserito e prepara le risposte. Niente viene usato prima che tu lo approvi.', prepare: 'Prepara con l\'IA', again: 'Prepara di nuovo', approve: 'Approva', unapprove: 'Non usarlo più', approved: 'Approvato', pending: 'Da approvare', asks: 'Cosa chiedere', doubts: 'Dubbi comuni', noPitch: 'Solo per i prodotti che l\'IA può consigliare.',
    columns: { name: 'nome', price: 'prezzo', kind: 'tipo', repeated: 'ripetuto' }, missing: (fields) => `Mancano le colonne: ${fields}.`, imported: (ok, bad, list) => `${ok} ${ok === 1 ? 'prodotto salvato' : 'prodotti salvati'}.${bad ? ` ${bad} ${bad === 1 ? 'riga' : 'righe'} con problemi: ${list}${bad > 5 ? '…' : ''}` : ''}`,
  },
  settings: {
    line: 'WhatsApp', connect: 'Collega WhatsApp', connecting: 'Collegamento…', connectText: 'Confermi in una finestra di Meta. WhatsApp Business resta sul tuo telefono.', connected: 'Collegato', off: 'Scollegato', reconnect: 'Collega di nuovo', disconnect: 'Scollega', disconnectAsk: 'L\'assistente smette di rispondere. Scollegare?', setup: 'Il collegamento con Meta non è ancora configurato su questo server.', billing: 'I messaggi li fattura Meta, direttamente alla farmacia.', failed: 'Il collegamento non è terminato. Riprova.', taken: 'Questo numero è già in un altro account.', cancelled: 'Hai chiuso la finestra prima di finire.',
    assistant: 'Assistente', aiOn: 'Rispondi ai clienti', assistantName: 'Nome dell\'assistente', pharmacy: 'Farmacia', name: 'Nome', address: 'Indirizzo', hours: 'Orari', delivery: 'Consegna: dove e in quanto tempo', fee: 'Costo di consegna (vuoto = niente consegna)', payment: 'Pagamenti accettati', pharmacist: 'Farmacista', offers: 'Offerte di oggi', offersHelp: 'Gli unici sconti che l\'assistente può citare.',
    answers: 'Risposte pronte', answersHelp: 'Per le domande che tornano sempre.', question: 'Domanda', reply: 'Risposta', addAnswer: 'Nuova risposta', removeAnswer: 'Togli', save: 'Salva', saved: 'Salvato.',
  },
  chat: { placeholder: 'Scrivi un messaggio', send: 'Invia', restart: 'Ricomincia', order: 'Ordine pronto', confirm: 'Conferma ordine', attention: 'La farmacia è stata avvisata', test: 'Questa è l\'IA vera con i tuoi prodotti. Nessun cliente la riceve.', scripted: 'Senza chiave IA: risposte dimostrative.', typing: 'Sta scrivendo' },
  error: { invalid: 'Controlla i dati e riprova.', offline: 'WhatsApp è scollegato.', window: 'Sono passate 24 ore dall\'ultimo messaggio del cliente. WhatsApp permette di rispondere solo dopo che scrive di nuovo.', send: 'Il messaggio non è partito. Riprova.', product: 'Controlla nome, tipo e prezzo.', repeated: 'C\'è già un prodotto con questo nome.', file: 'Scegli un file CSV fino a 2 MB.', ai: 'L\'IA non è ancora attiva su questo server.', plan: 'Il periodo di prova è finito.', slow: 'Troppe richieste di seguito. Aspetta un minuto.', pitch: 'L\'IA non è riuscita a prepararlo. Completa la descrizione e riprova.', fee: 'Il costo di consegna deve essere una cifra.', generic: 'Qualcosa non ha funzionato. Riprova.' },
}

export const copy: Record<Country, typeof br> = { br, it }
export type Copy = typeof br
