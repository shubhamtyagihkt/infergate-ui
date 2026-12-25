import { afterEach, expect, test, vi } from 'vitest'
import { generateImage, parseSeed, rewritePrompt } from './images'

afterEach(() => vi.unstubAllGlobals())

const signal = new AbortController().signal

test('parseSeed accepts whole numbers only', () => {
  expect(parseSeed(' ')).toBeUndefined()
  expect(parseSeed('0')).toBe(0)
  expect(() => parseSeed('-1')).toThrow()
  expect(() => parseSeed('1.5')).toThrow()
})

test('generateImage passes the seed to sd-server', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({ data: [{ b64_json: 'AAAA' }] }))
  vi.stubGlobal('fetch', fetch)
  await generateImage({ model: 'm', size: '512x512', prompt: 'a fox', seed: 3 }, signal)
  const body = JSON.parse(fetch.mock.calls[0][1]!.body as string)
  expect(body.prompt).toBe('a fox <sd_cpp_extra_args>{"seed":3}</sd_cpp_extra_args>')
})

test('rewritePrompt drops reasoning left in the reply', async () => {
  vi.stubGlobal('fetch', async () =>
    Response.json({ choices: [{ message: { content: 'hm</think>\n a blue fox ' } }] }),
  )
  expect(await rewritePrompt('m', 'a fox', 'blue', signal)).toBe('a blue fox')
})
