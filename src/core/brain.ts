import Anthropic from '@anthropic-ai/sdk'
import { TOOLS } from './tools'

export interface Call { id: string; name: string; input: unknown }
export interface Step { text: string; calls: Call[]; usage: { input: number; output: number } }

/** One conversation with whoever writes the messages: Claude, or the script of the website demo. */
export interface Brain {
  start(system: string, turns: { role: 'user' | 'assistant'; content: string }[]): Promise<Step>
  results(results: { id: string; content: string }[]): Promise<Step>
  correct(problem: string): Promise<Step>
}

export class ClaudeBrain implements Brain {
  private messages: Anthropic.MessageParam[] = []
  private system: Anthropic.TextBlockParam[] = []

  constructor(private client: Pick<Anthropic, 'messages'>, private model: string) {}

  start(system: string, turns: { role: 'user' | 'assistant'; content: string }[]) {
    this.system = [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }]
    this.messages = turns
    return this.ask()
  }

  results(results: { id: string; content: string }[]) {
    this.messages.push({ role: 'user', content: results.map(({ id, content }) => ({ type: 'tool_result', tool_use_id: id, content })) })
    return this.ask()
  }

  correct(problem: string) {
    this.messages.push({ role: 'user', content: problem })
    return this.ask()
  }

  private async ask(): Promise<Step> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 3000,
      output_config: { effort: 'low' },
      system: this.system,
      tools: TOOLS,
      messages: this.messages,
    })
    // The whole answer goes back untouched: the API checks the thinking blocks between tool calls.
    this.messages.push({ role: 'assistant', content: response.content })
    const { usage } = response
    return {
      text: response.stop_reason === 'max_tokens' || response.stop_reason === 'refusal'
        ? ''
        : response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n').trim(),
      calls: response.content.flatMap((block) => (block.type === 'tool_use' ? [{ id: block.id, name: block.name, input: block.input }] : [])),
      usage: { input: usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0), output: usage.output_tokens },
    }
  }
}
