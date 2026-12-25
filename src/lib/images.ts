import { httpError } from './api'
import { newId } from './id'

/** parseSeed reads the seed box: empty means automatic. */
export function parseSeed(text: string): number | undefined {
  if (!text.trim()) return undefined
  const seed = Number(text)
  if (!Number.isSafeInteger(seed) || seed < 0) {
    throw new Error('the seed must be a whole number, 0 or more')
  }
  return seed
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

const post = (url: string, body: object, signal: AbortSignal) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

const REWRITE =
  "You edit prompts for an image generator. Apply the requested change to the current prompt and reply with only the complete new prompt, one paragraph. Keep every detail the change does not affect. If something is to be removed, leave it out instead of writing 'no' or 'without'. If the request describes an unrelated new picture, reply with the request unchanged."

/** rewritePrompt asks a chat model to merge a follow-up into the previous prompt. */
export async function rewritePrompt(
  model: string,
  previous: string,
  change: string,
  signal: AbortSignal,
): Promise<string> {
  const messages = [
    { role: 'system', content: REWRITE },
    { role: 'user', content: `Current prompt: ${previous}\nRequested change: ${change}` },
  ]
  const res = await post(
    '/v1/chat/completions',
    { model, stream: false, temperature: 0.2, reasoning_effort: 'none', messages },
    signal,
  )
  if (!res.ok) throw await httpError(res)
  // Some models put their reasoning in the reply, ending in </think>.
  const text = (await res.json()).choices?.[0]?.message?.content?.split('</think>').pop().trim()
  if (!text) throw new Error(`${model} returned no prompt`)
  return text
}

/** generateImage returns a base64 PNG. */
export async function generateImage(
  { model, size, prompt, seed }: { model: string; size: string; prompt: string; seed: number },
  signal: AbortSignal,
): Promise<string> {
  const res = await post(
    '/v1/images/generations',
    {
      model,
      size,
      output_format: 'png',
      // sd-server reads the seed from this tag and removes it from the prompt.
      prompt: `${prompt} <sd_cpp_extra_args>${JSON.stringify({ seed })}</sd_cpp_extra_args>`,
    },
    signal,
  )
  if (!res.ok) throw await httpError(res)
  const b64 = (await res.json()).data?.[0]?.b64_json
  if (!b64) throw new Error('the backend returned no image')
  return b64
}

export const dataUrl = (b64: string) => `data:image/png;base64,${b64}`

/** saveImage stores a PNG beside its chat and returns its URL. */
export async function saveImage(chatId: string, b64: string): Promise<string> {
  const url = `/api/chats/${chatId}/images/${newId()}.png`
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  const res = await fetch(url, { method: 'PUT', body: new Blob([bytes], { type: 'image/png' }) })
  if (!res.ok) throw new Error(`could not save the image: ${res.status}`)
  return url
}
