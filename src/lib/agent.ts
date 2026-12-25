import { httpError } from './api'
import { sseData } from './sse'
import type { ToolStatus } from './types'

export interface AgentRequest {
  model: string
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[]
  temperature?: number
  reasoning_effort?: 'none'
  /** Only for the request: never part of a chat. */
  location?: { lat: number; lon: number }
  /** Defaults for a picture the model decides to make. */
  image?: { model?: string; size?: string; seed?: number }
}

export type AgentEvent =
  | { type: 'reasoning' | 'delta'; content: string }
  | ({ type: 'tool_status' } & ToolStatus)
  | { type: 'image'; b64: string; prompt: string; seed: number; size: string }
  | { type: 'error'; code: string; message: string }
  | { type: 'done' }

/** streamAgent runs one request and reports each event. It rejects if the stream is cut short. */
export async function streamAgent(
  request: AgentRequest,
  signal: AbortSignal,
  onEvent: (event: AgentEvent) => void | Promise<void>,
): Promise<void> {
  const res = await fetch('/v1/agent/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  })
  if (!res.ok || !res.body) throw await httpError(res)
  for await (const data of sseData(res.body)) {
    if (data === '[DONE]') return
    await onEvent(JSON.parse(data))
  }
  throw new Error('the connection closed before the reply ended')
}
