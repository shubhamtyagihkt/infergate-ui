import { httpError } from './api'
import type { Chat, ChatSummary } from './types'

async function call(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init)
  if (!res.ok) throw await httpError(res)
  return res
}

export const listChats = async (): Promise<ChatSummary[]> => (await call('/api/chats')).json()

export const getChat = async (id: string): Promise<Chat> => {
  const chat: Chat = await (await call(`/api/chats/${id}`)).json()
  return { ...chat, messages: chat.messages ?? [] }
}

export async function putChat({ id, title, model, system, messages }: Chat): Promise<void> {
  const saved = messages
    // A reply that failed before producing anything is not worth keeping.
    .filter((m) => m.content || m.reasoning || m.image)
    .map(({ role, content, reasoning, image, prompt, seed }) => ({
      role,
      content,
      reasoning,
      // An image that could not be stored stays in the page only.
      image: image?.startsWith('data:') ? undefined : image,
      prompt,
      seed,
    }))
  await call(`/api/chats/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title, model, system, messages: saved }),
  })
}

export const deleteChat = async (id: string): Promise<void> => {
  await call(`/api/chats/${id}`, { method: 'DELETE' })
}
