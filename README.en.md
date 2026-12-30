<p align="center"><img src="docs/bolhas/topo-en.svg" width="100%" alt="farmbot"></p>
<p align="center"><a href="README.md">Português</a> · <a href="README.en.md">English</a> · <a href="https://github.com/kallebesiqueira-dev/farmbot/actions/workflows/ci.yml"><img src="https://github.com/kallebesiqueira-dev/farmbot/actions/workflows/ci.yml/badge.svg" alt="CI" align="absmiddle"></a></p>

<br>
<h2 align="right"><img src="docs/bolhas/en-1.svg" height="58" alt="Hi! What is this?"></h2>

An app for pharmacies. It connects to the WhatsApp number they already use and looks after customers: **it asks, explains the product, answers doubts and hands over a finished order**. Each pharmacy has its own account, products and conversations.

It is not a CRM. There are four screens: conversations, orders, products and settings. In Portuguese and Italian.

<br>
<h2 align="right"><img src="docs/bolhas/en-2.svg" height="58" alt="Show me a sale"></h2>

<img src="docs/media/demo.gif" width="100%" alt="A customer asks for sunscreen, finds it expensive, gets an explanation and places the order">

<sub><a href="docs/media/demo.mp4">Watch in HD (MP4)</a> · the lines in the video come from the scripted demo, not the AI</sub>

<br>
<h2 align="right"><img src="docs/bolhas/en-3.svg" height="58" alt="How does it connect?"></h2>

With Meta's official button. The pharmacy clicks **Connect WhatsApp**, confirms in the app, and the number stays on its phone.

If someone answers from the phone, the AI goes quiet in that conversation. When the pharmacy hands it back, it carries on.

<br>
<h2 align="right"><img src="docs/bolhas/en-4.svg" height="58" alt="What if the AI gets it wrong?"></h2>

It writes, but it doesn't have the last word. Before leaving, every message is compared with the pharmacy's records:

```text
IA       Today it's R$ 49,90!
guard    R$ 49,90 is not registered. Write it again.
IA       It's R$ 69,90. Shall I set it aside?
customer  only sees the last one
```

It covers prices, discounts, doses, sizes and times. Two mistakes and a person takes over. The order doesn't depend on it either: price, stock and total come from the database.

<br>
<h2 align="right"><img src="docs/bolhas/en-5.svg" height="58" alt="And in an emergency?"></h2>

The AI isn't even called. Phrases such as *chest pain*, *can't breathe* or *I took 20 pills* hit a fixed rule with the right number (192 and 188 in Brazil, 112 in Italy), and the conversation jumps to the top of the pharmacy's list.

<br>
<h2 align="right"><img src="docs/bolhas/en-6.svg" height="58" alt="Does it sell medicines too?"></h2>

It depends on the product and the country, because WhatsApp has rules:

| | 🇧🇷 | 🇮🇹 |
|---|---|---|
| Beauty, hygiene, supplements | recommends and sells | recommends and sells |
| Over-the-counter medicine | explains and takes the order, never pushes | calls the pharmacist |
| Prescription, medical device, infant formula | calls the pharmacist | calls the pharmacist |

The table lives in [`src/core/policy.ts`](src/core/policy.ts). Before using it with real customers, check the current [Meta](https://business.whatsapp.com/policy) policy and local health rules.

<br>
<h2 align="right"><img src="docs/bolhas/en-7.svg" height="58" alt="What is inside?"></h2>

<img src="docs/media/uml.gif" width="100%" alt="Moving UML: the journey of a message and who is answering">

<sub><a href="docs/media/uml.mp4">Watch in HD (MP4)</a></sub>

<details><summary><b>The same journey, step by step</b></summary>

```mermaid
sequenceDiagram
    actor C as Customer
    participant W as WhatsApp
    participant F as Farmbot
    participant I as Claude
    participant D as Postgres
    C->>W: any sunscreen?
    W->>F: signed webhook
    F->>D: saved exactly once
    F->>F: danger? asked for a person?
    F->>I: conversation and rules
    I->>F: search_products
    F->>D: this pharmacy's products only
    F-->>I: price, stock, facts
    I-->>F: answer
    F->>F: checks prices and doses
    F->>W: text and order button
    W->>C: answer
```
</details>

<details><summary><b>What is stored</b></summary>

```mermaid
erDiagram
    USER ||--|| PHARMACY : owns
    PHARMACY ||--o| CHANNEL : "WhatsApp"
    PHARMACY ||--o{ PRODUCT : sells
    PHARMACY ||--o{ CONVERSATION : answers
    CONVERSATION ||--o{ MESSAGE : has
    CONVERSATION |o--o{ ORDER : creates
    ORDER ||--|{ ORDER_ITEM : lists
```

WhatsApp access is encrypted and the key isn't in the database. Idle conversations are deleted after 90 days.
</details>

Built with Next.js 16, TypeScript, Postgres (Drizzle), Better Auth, Claude and the WhatsApp Cloud API.

<br>
<h2 align="right"><img src="docs/bolhas/en-8.svg" height="58" alt="I want to run it"></h2>

No database to install and no keys needed:

```bash
git clone https://github.com/kallebesiqueira-dev/farmbot.git
cd farmbot
npm install
npm run dev
```

Open `localhost:3000`, create an account and load the samples. Without an AI key the test chat uses scripted answers. With `ANTHROPIC_API_KEY` in `.env`, Claude answers.

```bash
npm test          # full sale, isolation between pharmacies, guards, Meta
npm run lint && npm run typecheck
```

<br>
<h2 align="right"><img src="docs/bolhas/en-9.svg" height="58" alt="And going live?"></h2>

1. Create a Postgres (Supabase works) and run `node --env-file=.env scripts/migrate.mjs`
2. Deploy to Vercel with the variables from [`.env.example`](.env.example)
3. Set up the Meta app: [docs/meta.md](docs/meta.md)

The free trial lasts 7 days. Until automatic billing arrives, a paying pharmacy is activated with:

```bash
node --env-file=.env scripts/activate.mjs owner@pharmacy.com 31
```

<br>
<h2 align="right"><img src="docs/bolhas/en-10.svg" height="58" alt="Who made it?"></h2>

**Kallebe Gallo**, FullStack AI Engineer · [GitHub](https://github.com/kallebesiqueira-dev)

<sub>Licence [MIT](LICENSE). The pharmacy, brands and prices in the demos are invented. Farmbot does not replace a pharmacist.</sub>
