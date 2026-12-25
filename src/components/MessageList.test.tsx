import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Chat } from '../lib/types'
import { MessageList } from './MessageList'

const chat = { id: 'a', title: 't', model: 'm', system: '', messages: [] } as unknown as Chat

function setup() {
  render(<MessageList chat={chat} onUseSeed={() => {}} />)
  const log = screen.getByRole('log')
  let height = 500
  Object.defineProperty(log, 'scrollHeight', { get: () => height })
  Object.defineProperty(log, 'clientHeight', { value: 400 })
  return { log, grow: (to: number) => (height = to) }
}

test('keeps following when content grows before the scroll event arrives', () => {
  const { log, grow } = setup()
  log.scrollTop = 100
  grow(900) // a picture loads
  fireEvent.scroll(log)
  fireEvent.load(log)
  expect(log.scrollTop).toBe(900)
})

test('stops following once the reader scrolls up', () => {
  const { log, grow } = setup()
  grow(900)
  log.scrollTop = 500
  fireEvent.scroll(log)
  log.scrollTop = 200
  fireEvent.scroll(log)
  fireEvent.load(log)
  expect(log.scrollTop).toBe(200)
})
