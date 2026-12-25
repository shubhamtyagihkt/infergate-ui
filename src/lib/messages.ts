import type { AgentRequest } from './agent'
import type { Chat, Message } from './types'

function content({ content, image, prompt, seed }: Message): string {
  if (!image) return content
  // The orchestrator is stateless: this note is what lets it follow up on a picture.
  const note = prompt
    ? `[generated an image: ${prompt}${seed == null ? '' : ` (seed ${seed})`}]`
    : '[generated an image]'
  return content ? `${content}\n\n${note}` : note
}

/** requestMessages is the whole conversation, which is all the memory the model has. */
export function requestMessages(chat: Chat): AgentRequest['messages'] {
  const history = chat.messages
    .map((m) => ({ role: m.role, content: content(m) }))
    .filter((m) => m.content)
  return chat.system?.trim() ? [{ role: 'system', content: chat.system }, ...history] : history
}
