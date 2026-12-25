import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Markdown } from './Markdown'

test('renders no raw HTML, script links or remote images', () => {
  const { container } = render(
    <Markdown
      text={'<img src=x onerror=alert(1)><script>x</script>\n\n[a](javascript:alert(1)) ![pic](https://example.com/p.png)'}
    />,
  )
  expect(container.querySelector('img, script')).toBeNull()
  expect(container.querySelector('a[href^="javascript"]')).toBeNull()
  expect(screen.getByRole('link', { name: 'pic' })).toHaveAttribute('rel', 'noopener noreferrer nofollow')
})

test('copies a code block', async () => {
  const user = userEvent.setup()
  const write = vi.spyOn(navigator.clipboard, 'writeText')
  render(<Markdown text={'```js\nconst a = 1\n```'} />)
  expect(screen.getByText('js')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Copy' }))
  expect(write).toHaveBeenCalledWith('const a = 1')
  expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
})
