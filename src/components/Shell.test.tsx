import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { DESKTOP } from '../hooks/useMediaQuery'
import { setMedia } from '../test/media'
import { Shell } from './Shell'

const shell = () =>
  render(
    <Shell sidebar={(close) => <button onClick={close}>pick</button>} header={null}>
      content
    </Shell>,
  )

test('the sidebar is open on wide screens and can be collapsed', async () => {
  setMedia([DESKTOP])
  shell()
  expect(screen.getByRole('button', { name: 'pick' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Hide chat list' }))
  expect(screen.queryByRole('button', { name: 'pick' })).not.toBeInTheDocument()
})

test('the sidebar is a drawer on narrow screens and closes after a choice', async () => {
  shell()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show chat list' }))
  expect(screen.getByRole('dialog', { name: 'Chat list' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'pick' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
