import { afterEach, expect, test, vi } from 'vitest'
import { httpError, listModels } from './api'

afterEach(() => vi.unstubAllGlobals())

test('listModels returns the data array', async () => {
  const data = [{ id: 'qwen3.5', type: 'chat' }]
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data })))
  expect(await listModels()).toEqual(data)
})

test('httpError prefers the error message of a JSON body', async () => {
  const res = new Response('{"error":{"message":"no such model","code":"x"}}', { status: 404 })
  expect((await httpError(res)).message).toBe('404 no such model')
})

test('httpError keeps a plain text body', async () => {
  const res = new Response('bad gateway\n', { status: 502 })
  expect((await httpError(res)).message).toBe('502 bad gateway')
})
