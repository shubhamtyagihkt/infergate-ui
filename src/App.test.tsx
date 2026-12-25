import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { DESKTOP } from './hooks/useMediaQuery'
import { fakeBff } from './test/fakeBff'
import { setMedia } from './test/media'

afterEach(() => vi.unstubAllGlobals())

test('greets and lists the models from the BFF', async () => {
  fakeBff()
  render(<App />)
  expect(screen.getByRole('heading', { name: 'What can I help with?' })).toBeInTheDocument()
  expect(await screen.findByRole('option', { name: 'z-image-turbo' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Model' })).toHaveValue('qwen3.5')
})

test('says when the models cannot be loaded', async () => {
  vi.stubGlobal('fetch', async () => new Response('down', { status: 502 }))
  render(<App />)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
})

test('chats, lists the saved chat and reopens it', async () => {
  setMedia([DESKTOP])
  fakeBff()
  render(<App />)
  await screen.findByRole('option', { name: 'qwen3.5' })
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'hi{Enter}')
  expect(await screen.findByText('Hello')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'New chat' }))
  expect(screen.queryByText('Hello')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'hi' }))
  expect(await screen.findByText('Hello')).toBeInTheDocument()
})

test('an image model gets its own options and makes a picture', async () => {
  const bff = fakeBff()
  render(<App />)
  await screen.findByRole('option', { name: 'z-image-turbo' })
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Model' }), 'z-image-turbo')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Image size' }), '768x768')
  await userEvent.type(screen.getByRole('textbox', { name: 'Seed' }), '11')
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'a fox{Enter}')
  expect(await screen.findByRole('img', { name: 'a fox' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Use seed 11' })).toBeInTheDocument()
  const request = bff.calls.find((c) => c.url === '/v1/images/generations')
  expect(request?.body).toMatchObject({ model: 'z-image-turbo', size: '768x768' })
})

test('thinking, temperature, theme and system prompt reach the request', async () => {
  const bff = fakeBff()
  render(<App />)
  await screen.findByRole('option', { name: 'qwen3.5' })
  await userEvent.click(screen.getByRole('button', { name: 'Thinking' }))
  await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
  await userEvent.type(screen.getByRole('textbox', { name: 'System prompt' }), 'be brief')
  fireEvent.change(screen.getByRole('slider'), { target: { value: '0.3' } })
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'dark')
  expect(document.documentElement.dataset.theme).toBe('dark')
  await userEvent.click(screen.getByRole('button', { name: 'Close settings' }))
  await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'hi{Enter}')
  await screen.findByText('Hello')
  const request = bff.calls.find((c) => c.url === '/v1/agent/chat')!.body
  expect(request).toMatchObject({
    reasoning_effort: 'none',
    temperature: 0.3,
    messages: [{ role: 'system', content: 'be brief' }, { role: 'user', content: 'hi' }],
  })
  expect(request).not.toHaveProperty('location')
})
