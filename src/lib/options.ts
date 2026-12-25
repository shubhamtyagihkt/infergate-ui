import { useState } from 'react'

export const SIZES = ['512x512', '768x768', '1024x1024', '768x1024', '1024x768']

/** Generation settings kept in localStorage. They hold no chat content. */
export interface Options {
  size: string
  /** How a follow-up to a picture works: 'off', 'append' or a chat model that rewrites. */
  follow: string | null
  think: boolean
  /** null means "not sent": the model's own default applies. */
  temperature: number | null
  /** Image model for pictures a chat model makes; '' leaves it to the server. */
  imageModel: string
  theme: 'system' | 'light' | 'dark'
}

const defaults: Options = {
  size: SIZES[0],
  follow: null,
  think: true,
  temperature: null,
  imageModel: '',
  theme: 'system',
}

export function loadOptions(): Options {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem('opts') ?? '{}') }
  } catch {
    return defaults
  }
}

export function useOptions() {
  const [options, setOptions] = useState(loadOptions)
  const update = (change: Partial<Options>) =>
    setOptions((previous) => {
      const next = { ...previous, ...change }
      localStorage.setItem('opts', JSON.stringify(next))
      return next
    })
  return [options, update] as const
}

/** followMode keeps the saved choice if that model still exists. */
export function followMode(saved: string | null, chatModels: string[]): string {
  if (saved && ['off', 'append', ...chatModels].includes(saved)) return saved
  return chatModels.includes('qwen3.5') ? 'qwen3.5' : 'append'
}
