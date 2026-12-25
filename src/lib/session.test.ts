import { afterEach, describe, expect, test, vi } from 'vitest'
import { fakeBff, openStream, sse } from '../test/fakeBff'
import { newId } from './id'
import { ChatSession } from './session'

afterEach(() => vi.unstubAllGlobals())

const settings = { model: 'qwen3.5' }
const last = (s: ChatSession) => s.snapshot().chat.messages.at(-1)

test('newId is a valid, unique chat id', () => {
  expect(newId()).toMatch(/^[0-9a-f]{24}$/)
  expect(newId()).not.toBe(newId())
})

describe('ChatSession', () => {
  test('streams a reply and saves the chat', async () => {
    const bff = fakeBff({
      reply: () =>
        new Response(
          sse(
            { type: 'reasoning', content: 'hm' },
            { type: 'delta', content: 'Hel' },
            { type: 'delta', content: 'lo' },
            { type: 'done' },
          ),
        ),
    })
    const session = new ChatSession()
    await session.send('hi there', settings)
    expect(last(session)).toMatchObject({ content: 'Hello', reasoning: 'hm', pending: false })
    const [saved] = [...bff.chats.values()]
    expect(saved).toMatchObject({ title: 'hi there', model: 'qwen3.5' })
    expect(saved.messages).toEqual([
      { role: 'user', content: 'hi there' },
      { role: 'assistant', content: 'Hello', reasoning: 'hm' },
    ])
    expect(session.snapshot().chats).toHaveLength(1)
  })

  test('an incognito chat never touches the history API', async () => {
    const bff = fakeBff()
    const session = new ChatSession()
    session.newChat(true)
    await session.send('secret', settings)
    expect(last(session)).toMatchObject({ content: 'Hello' })
    expect(bff.calls.map((c) => c.url)).toEqual(['/v1/agent/chat'])
  })

  test('Stop keeps what arrived', async () => {
    const stream = openStream()
    fakeBff({ reply: stream.response })
    const session = new ChatSession()
    const sent = session.send('hi', settings)
    stream.push({ type: 'delta', content: 'par' })
    await vi.waitFor(() => expect(last(session)?.content).toBe('par'))
    session.stop()
    await sent
    expect(last(session)).toMatchObject({ content: 'par', pending: false })
    expect(last(session)?.error).toBeUndefined()
    expect(session.snapshot().busy).toBe(false)
  })

  test.each([
    ['an HTTP error', () => Response.json({ error: { message: 'bad model' } }, { status: 400 }), '400 bad model'],
    ['an error event', () => new Response(sse({ type: 'error', code: 'x', message: 'backend down' }, { type: 'done' })), 'backend down'],
    ['a cut stream', () => new Response('data: {"type":"delta","content":"a"}\n\n'), 'the connection closed before the reply ended'],
  ])('shows %s', async (_, reply, message) => {
    fakeBff({ reply })
    const session = new ChatSession()
    await session.send('hi', settings)
    expect(last(session)?.error).toBe(message)
  })

  test('a reply keeps going while another chat is open', async () => {
    const stream = openStream()
    const bff = fakeBff({ reply: stream.response })
    const session = new ChatSession()
    const sent = session.send('first', settings)
    const id = session.snapshot().chat.id
    session.newChat(false)
    expect(session.snapshot().chats).toEqual([{ id, title: 'first' }])
    stream.push({ type: 'delta', content: 'done' })
    stream.close()
    await sent
    expect(session.snapshot().chat.messages).toEqual([])
    expect(bff.chats.get(id)?.messages).toHaveLength(2)
    await session.open(id)
    expect(last(session)?.content).toBe('done')
  })

  test('deleting the generating chat does not save it again', async () => {
    const stream = openStream()
    const bff = fakeBff({ reply: stream.response })
    const session = new ChatSession()
    const sent = session.send('first', settings)
    const id = session.snapshot().chat.id
    await session.remove(id)
    await sent
    expect(bff.chats.size).toBe(0)
    expect(bff.calls.some((c) => c.method === 'PUT')).toBe(false)
    expect(session.snapshot().chat.id).not.toBe(id)
  })

  test('reports a history failure', async () => {
    vi.stubGlobal('fetch', async () => new Response('disk full', { status: 500 }))
    const session = new ChatSession()
    await session.refresh()
    expect(session.snapshot().error).toBe('Could not list chats: 500 disk full')
  })
})
