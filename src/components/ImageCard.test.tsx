import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { ImageCard } from './ImageCard'
import { ToolChips } from './ToolChips'

test('offers download, seed reuse and the prompt', async () => {
  const use = vi.fn()
  render(<ImageCard src="/api/chats/a/images/b.png" prompt="a fox" seed={4} onUseSeed={use} />)
  expect(screen.getByRole('img', { name: 'a fox' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('download', 'infergate-4.png')
  await userEvent.click(screen.getByRole('button', { name: 'Use seed 4' }))
  expect(use).toHaveBeenCalledWith(4)
})

test('loads no picture from elsewhere', () => {
  render(<ImageCard src="https://example.com/x.png" onUseSeed={() => {}} />)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test('names what each tool is doing', () => {
  render(
    <ToolChips
      tools={[
        { id: '1', name: 'get_weather', status: 'running' },
        { id: '2', name: 'generate_image', status: 'error', message: 'busy' },
      ]}
    />,
  )
  expect(screen.getByText('Checking the weather…')).toBeInTheDocument()
  expect(screen.getByText(/Image not made \(busy\)/)).toBeInTheDocument()
})
