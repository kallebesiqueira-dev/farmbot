import type Anthropic from '@anthropic-ai/sdk'

const object = (properties: Record<string, unknown>) => ({ type: 'object' as const, properties, required: Object.keys(properties), additionalProperties: false })

export const TOOLS: Anthropic.Tool[] = [
  {
    name: 'search_products',
    description: 'Searches what this pharmacy sells. Use words for the product, the brand or the need ("protetor solar pele oleosa", "crema mani secche"). Returns price, stock, facts and stance. If nothing comes back, try once more with a simpler word.',
    strict: true,
    input_schema: object({ query: { type: 'string', description: 'A few words, in the language of the catalogue' } }),
  },
  {
    name: 'create_order',
    description: 'Creates the order and a button for the customer to confirm it. Only after the customer clearly said they want these products. It does not charge anything.',
    strict: true,
    input_schema: object({
      items: { type: 'array', items: object({ product_id: { type: 'string', description: 'The id returned by search_products' }, quantity: { type: 'integer' } }) },
    }),
  },
  {
    name: 'ask_pharmacist',
    description: 'Calls a person from the pharmacy into this conversation. Your next message must tell the customer that someone is coming, without promising a time.',
    strict: true,
    input_schema: object({ reason: { type: 'string', description: 'One sentence for the pharmacist: what the customer needs' } }),
  },
]
