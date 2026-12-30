<p align="center"><img src="docs/bolhas/topo-pt.svg" width="100%" alt="farmbot"></p>
<p align="center"><a href="README.md">Português</a> · <a href="README.en.md">English</a> · <a href="https://github.com/kallebesiqueira-dev/farmbot/actions/workflows/ci.yml"><img src="https://github.com/kallebesiqueira-dev/farmbot/actions/workflows/ci.yml/badge.svg" alt="CI" align="absmiddle"></a></p>

<br>
<h2 align="right"><img src="docs/bolhas/pt-1.svg" height="58" alt="Oi! O que é isso?"></h2>

Um aplicativo para farmácias. Ele conecta no WhatsApp que a farmácia já usa e atende os clientes: **pergunta, explica o produto, responde às dúvidas e entrega o pedido pronto**. Cada farmácia tem sua conta, seus produtos e suas conversas.

Não é um CRM. São quatro telas: conversas, pedidos, produtos e ajustes. Em português e italiano.

<br>
<h2 align="right"><img src="docs/bolhas/pt-2.svg" height="58" alt="Me mostra vendendo"></h2>

<img src="docs/media/demo.gif" width="100%" alt="Um cliente pede um protetor solar, acha caro, recebe a explicação e fecha o pedido">

<sub><a href="docs/media/demo.mp4">Ver em alta (MP4)</a> · as frases do vídeo são da demonstração, não da IA</sub>

<br>
<h2 align="right"><img src="docs/bolhas/pt-3.svg" height="58" alt="E como conecta?"></h2>

Com o botão oficial da Meta. A farmácia clica em **Conectar WhatsApp**, confirma no aplicativo e o número continua no celular dela.

Se alguém responde pelo celular, a IA se cala naquela conversa. Quando a farmácia devolve, ela continua.

<br>
<h2 align="right"><img src="docs/bolhas/pt-4.svg" height="58" alt="E se a IA falar besteira?"></h2>

Ela escreve, mas não tem a última palavra. Antes de sair, cada mensagem é comparada com o cadastro:

```text
IA       Hoje sai por R$ 49,90!
trava    R$ 49,90 não existe no cadastro. Escreva de novo.
IA       Sai por R$ 69,90. Quer que eu separe?
cliente  recebe só a última
```

Vale para preço, desconto, dose, tamanho e prazo. Errou duas vezes, a conversa vai para uma pessoa. O pedido também não depende dela: preço, estoque e total saem do banco de dados.

<br>
<h2 align="right"><img src="docs/bolhas/pt-5.svg" height="58" alt="E se for uma emergência?"></h2>

A IA nem é chamada. Frases como *dor no peito*, *falta de ar* e *tomei 20 comprimidos* caem numa regra fixa, com o número certo (192 e 188 no Brasil, 112 na Itália), e a conversa sobe para o topo da lista da farmácia.

<br>
<h2 align="right"><img src="docs/bolhas/pt-6.svg" height="58" alt="Vende remédio também?"></h2>

Depende do produto e do país, porque o WhatsApp tem regras:

| | 🇧🇷 | 🇮🇹 |
|---|---|---|
| Beleza, higiene, suplemento | recomenda e vende | recomenda e vende |
| Remédio sem receita | explica e anota o pedido, sem empurrar | chama o farmacêutico |
| Com receita, aparelho médico, fórmula infantil | chama o farmacêutico | chama o farmacêutico |

A tabela vive em [`src/core/policy.ts`](src/core/policy.ts). Antes de usar com clientes reais, confira as regras da [Meta](https://business.whatsapp.com/policy) e da vigilância sanitária.

<br>
<h2 align="right"><img src="docs/bolhas/pt-7.svg" height="58" alt="Como é por dentro?"></h2>

<img src="docs/media/uml.gif" width="100%" alt="UML em movimento: a viagem de uma mensagem e quem está atendendo">

<sub><a href="docs/media/uml.mp4">Ver em alta (MP4)</a></sub>

<details><summary><b>A mesma viagem, passo a passo</b></summary>

```mermaid
sequenceDiagram
    actor C as Cliente
    participant W as WhatsApp
    participant F as Farmbot
    participant I as Claude
    participant D as Postgres
    C->>W: tem protetor?
    W->>F: webhook assinado
    F->>D: guarda uma vez só
    F->>F: perigo? pediu pessoa?
    F->>I: conversa e regras
    I->>F: search_products
    F->>D: só produtos desta farmácia
    F-->>I: preço, estoque, fatos
    I-->>F: resposta
    F->>F: confere preço e dose
    F->>W: texto e botão do pedido
    W->>C: resposta
```
</details>

<details><summary><b>O que fica guardado</b></summary>

```mermaid
erDiagram
    USER ||--|| PHARMACY : tem
    PHARMACY ||--o| CHANNEL : "WhatsApp"
    PHARMACY ||--o{ PRODUCT : vende
    PHARMACY ||--o{ CONVERSATION : atende
    CONVERSATION ||--o{ MESSAGE : contem
    CONVERSATION |o--o{ ORDER : gera
    ORDER ||--|{ ORDER_ITEM : lista
```

O acesso ao WhatsApp fica cifrado e a chave não está no banco. Conversas sem movimento somem depois de 90 dias.
</details>

Feito com Next.js 16, TypeScript, Postgres (Drizzle), Better Auth, Claude e a WhatsApp Cloud API.

<br>
<h2 align="right"><img src="docs/bolhas/pt-8.svg" height="58" alt="Quero rodar aqui"></h2>

Não precisa instalar banco nem ter chave nenhuma:

```bash
git clone https://github.com/kallebesiqueira-dev/farmbot.git
cd farmbot
npm install
npm run dev
```

Abra `localhost:3000`, crie uma conta e clique em **Usar exemplos**. Sem chave de IA, o chat de teste usa respostas prontas. Com `ANTHROPIC_API_KEY` no `.env`, quem responde é o Claude.

```bash
npm test          # venda completa, isolamento entre farmácias, travas, Meta
npm run lint && npm run typecheck
```

<br>
<h2 align="right"><img src="docs/bolhas/pt-9.svg" height="58" alt="E para pôr no ar?"></h2>

1. Crie um Postgres (Supabase serve) e rode `node --env-file=.env scripts/migrate.mjs`
2. Publique na Vercel com as variáveis de [`.env.example`](.env.example)
3. Configure o aplicativo da Meta: [docs/meta.md](docs/meta.md)

O teste grátis dura 7 dias. Enquanto a cobrança automática não chega, uma farmácia paga é ativada com:

```bash
node --env-file=.env scripts/activate.mjs dono@farmacia.com 31
```

<br>
<h2 align="right"><img src="docs/bolhas/pt-10.svg" height="58" alt="Quem fez?"></h2>

**Kallebe Gallo**, FullStack AI Engineer · [GitHub](https://github.com/kallebesiqueira-dev)

<sub>Licença [MIT](LICENSE). Farmácia, marcas e preços das demonstrações são inventados. O Farmbot não substitui o farmacêutico.</sub>
