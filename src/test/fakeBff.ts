import { vi } from 'vitest'
import type { Chat } from '../lib/types'

export interface Call {
  method: string
  url: string
  body: unknown
}

export const sse = (...events: object[]) =>
  events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n'

/** fakeBff replaces fetch with an in-memory BFF and records what the UI sends. */
export function fakeBff(options: { reply?: () => Response | Promise<Response> } = {}) {
  const calls: Call[] = []
  const chats = new Map<string, Chat>()
  const reply =
    options.reply ?? (() => new Response(sse({ type: 'delta', content: 'Hello' }, { type: 'done' })))

  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body
    calls.push({ method, url, body })
    if (url === '/v1/models') {
      return Response.json({
        data: [
          { id: 'qwen3.5', type: 'chat' },
          { id: 'z-image-turbo', type: 'image' },
        ],
      })
    }
    if (url === '/v1/agent/chat') {
      const res = await reply()
      // As real fetch does, fail the body when the request is aborted.
      const stream = res.body?.pipeThrough(new TransformStream(), { signal: init.signal! })
      return new Response(stream, { status: res.status })
    }
    if (url === '/api/chats') {
      return Response.json([...chats.values()].map(({ id, title }) => ({ id, title })))
    }
    if (url === '/v1/images/generations') return Response.json({ data: [{ b64_json: 'AAAA' }] })
    if (url === '/v1/chat/completions') {
      return Response.json({ choices: [{ message: { content: 'a rewritten prompt' } }] })
    }
    if (url.includes('/images/')) return new Response(null, { status: 204 })
    const id = url.split('/')[3]
    if (method === 'PUT') chats.set(id, { ...(body as Chat), id })
    if (method === 'DELETE') chats.delete(id)
    if (method === 'GET') return chats.has(id) ? Response.json(chats.get(id)) : notFound()
    return new Response(null, { status: 204 })
  })

  return { calls, chats }
}

const notFound = () => new Response('not found', { status: 404 })

/** openStream is a reply that stays open until the test pushes to it or closes it. */
export function openStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) })
  const encoder = new TextEncoder()
  return {
    response: () => new Response(body),
    push: (event: object) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
    close: () => {
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  }
}
