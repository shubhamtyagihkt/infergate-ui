import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { TOUCH } from '../hooks/useMediaQuery'
import { setMedia } from '../test/media'
import { Composer } from './Composer'

function setup(busy = false) {
  const onSend = vi.fn()
  const onStop = vi.fn()
  render(<Composer placeholder="Message" busy={busy} onSend={onSend} onStop={onStop} />)
  return { onSend, onStop, box: screen.getByRole('textbox', { name: 'Message' }) }
}

test('Enter sends and Shift+Enter adds a line', async () => {
  const { onSend, box } = setup()
  await userEvent.type(box, 'a{Shift>}{Enter}{/Shift}b{Enter}')
  expect(onSend).toHaveBeenCalledExactlyOnceWith('a\nb')
  expect(box).toHaveValue('')
})

test('Enter adds a line on a touch keyboard; the button sends', async () => {
  setMedia([TOUCH])
  const { onSend, box } = setup()
  await userEvent.type(box, 'a{Enter}b')
  expect(onSend).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Send' }))
  expect(onSend).toHaveBeenCalledExactlyOnceWith('a\nb')
})

test('offers Stop while busy and does not send', async () => {
  const { onSend, onStop, box } = setup(true)
  await userEvent.type(box, 'hello{Enter}')
  expect(onSend).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Stop' }))
  expect(onStop).toHaveBeenCalled()
  expect(box).toHaveValue('hello')
})
