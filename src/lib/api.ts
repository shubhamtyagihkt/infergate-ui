import type { Model } from './types'

/** httpError reads the BFF's `{"error":{"message"}}` body, or plain text. */
export async function httpError(res: Response): Promise<Error> {
  const body = await res.text().catch(() => '')
  let message = body.trim()
  try {
    message = JSON.parse(body).error.message ?? message
  } catch {
    // not JSON: keep the text
  }
  return new Error(`${res.status} ${message || res.statusText}`.trim())
}

export async function listModels(): Promise<Model[]> {
  const res = await fetch('/v1/models')
  if (!res.ok) throw await httpError(res)
  return (await res.json()).data
}
