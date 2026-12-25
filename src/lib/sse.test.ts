import { expect, test } from 'vitest'
import { sseData } from './sse'

test('joins lines split across chunks and accepts CRLF', async () => {
  const chunks = ['data: {"a"', ':1}\r\n\r\n: ping\n\nda', 'ta: [DONE]\n\n']
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      chunks.forEach((chunk) => c.enqueue(new TextEncoder().encode(chunk)))
      c.close()
    },
  })
  const got = []
  for await (const data of sseData(body)) got.push(data)
  expect(got).toEqual(['{"a":1}', '[DONE]'])
})
