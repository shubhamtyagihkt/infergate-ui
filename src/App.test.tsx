import { render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from './App'

afterEach(() => vi.unstubAllGlobals())

test('greets and lists the models from the BFF', async () => {
  const data = [
    { id: 'qwen3.5', type: 'chat' },
    { id: 'z-image-turbo', type: 'image' },
  ]
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data })))
  render(<App />)
  expect(screen.getByRole('heading', { name: 'What can I help with?' })).toBeInTheDocument()
  expect(await screen.findByRole('option', { name: 'z-image-turbo' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Model' })).toHaveValue('qwen3.5')
})

test('says when the models cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 502 })))
  render(<App />)
  expect(await screen.findByRole('alert')).toHaveTextContent('502 down')
})
