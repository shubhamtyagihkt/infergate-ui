// An in-memory BFF for the browser tests. It follows the contract of the real
// one; what an agent reply does depends on a word in the last message.
import { createServer } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { crc32, deflateSync } from 'node:zlib'

const port = Number(process.env.PORT ?? 4599)
const chats = new Map()
const images = new Map()
let requests = []

/** png draws a small gradient, so screenshots show a picture. */
function png(size = 256) {
  const rows = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0, i = 0; y < size; y++) {
    i++ // no filter
    for (let x = 0; x < size; x++, i += 3) rows.set([x % 256, (y % 256) / 2 + 60, 180], i)
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header.set([8, 2], 8) // 8-bit RGB
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const picture = png()

const answer = `## Sorting a list

Use the built-in \`sorted\` function. It returns a **new** list:

\`\`\`python
numbers = [3, 1, 2]
print(sorted(numbers, key=lambda n: -n))  # a deliberately long line that has to scroll inside its own block
\`\`\`

| call | changes the list |
| --- | --- |
| \`sorted(x)\` | no |
| \`x.sort()\` | yes |

More at [the docs](https://docs.python.org/3/howto/sorting.html).`

function* script({ messages }) {
  const last = messages.at(-1).content
  if (last.includes('draw')) {
    const tool = { type: 'tool_status', id: 'call_1', name: 'generate_image' }
    yield { ...tool, status: 'running' }
    yield { type: 'image', b64: picture.toString('base64'), prompt: 'a lighthouse at dusk', seed: 42, size: '512x512' }
    yield { ...tool, status: 'done' }
    yield { type: 'delta', content: 'Here is your lighthouse.' }
  } else if (last.includes('weather')) {
    const tool = { type: 'tool_status', id: 'call_1', name: 'get_weather' }
    yield { type: 'reasoning', content: 'The user wants the local forecast.' }
    yield { ...tool, status: 'running' }
    yield { ...tool, status: 'done' }
    yield { type: 'delta', content: 'It is 21 °C and clear where you are.' }
  } else if (last.includes('slow')) {
    yield { type: 'delta', content: 'This reply starts' }
    for (;;) yield { type: 'reasoning', content: '' }
  } else if (last.includes('fail')) {
    yield { type: 'error', code: 'gateway_unavailable', message: 'the model backend is down' }
  } else {
    for (const word of answer.split(/(?<= )/)) yield { type: 'delta', content: word }
  }
  yield { type: 'done' }
}

const json = (res, value, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(value))
}

const read = async (req) => Buffer.concat(await req.toArray())

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://mock')
  const body = await read(req)
  const data = () => JSON.parse(body)

  // Test controls.
  if (pathname === '/__reset') {
    chats.clear()
    images.clear()
    requests = []
    return json(res, {})
  }
  if (pathname === '/__requests') return json(res, requests)

  requests.push({
    method: req.method,
    path: pathname,
    body: req.headers['content-type'] === 'application/json' ? data() : null,
  })

  if (pathname === '/v1/models') {
    return json(res, {
      data: [
        { id: 'qwen3.5', type: 'chat' },
        { id: 'llama-local', type: 'chat' },
        { id: 'z-image-turbo', type: 'image' },
      ],
    })
  }
  if (pathname === '/v1/agent/chat') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
    for (const event of script(data())) {
      if (res.destroyed) return
      res.write(`data: ${JSON.stringify(event)}\n\n`)
      await sleep(10)
    }
    return res.end('data: [DONE]\n\n')
  }
  if (pathname === '/v1/images/generations') {
    return json(res, { data: [{ b64_json: picture.toString('base64') }] })
  }
  if (pathname === '/api/chats') {
    return json(res, [...chats.values()].reverse().map(({ id, title }) => ({ id, title })))
  }
  const [, , , id, kind] = pathname.split('/')
  if (kind === 'images') {
    if (req.method === 'PUT') images.set(pathname, body)
    else if (!images.has(pathname)) return json(res, {}, 404)
    else {
      res.writeHead(200, { 'content-type': 'image/png' })
      return res.end(images.get(pathname))
    }
  } else if (req.method === 'PUT') chats.set(id, { ...data(), id })
  else if (req.method === 'DELETE') chats.delete(id)
  else if (chats.has(id)) return json(res, chats.get(id))
  else return json(res, {}, 404)
  res.writeHead(204)
  res.end()
}).listen(port, '127.0.0.1')
