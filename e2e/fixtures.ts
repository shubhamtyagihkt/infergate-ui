import { test as base, expect, type Page } from '@playwright/test'
import { MOCK } from '../playwright.config'

interface Request {
  method: string
  path: string
  body: Record<string, unknown> | null
}

export const test = base.extend<{ sent: (path: string) => Promise<Request[]>; app: Page }>({
  app: async ({ page, request }, provide) => {
    await request.post(`${MOCK}/__reset`)
    const errors: Error[] = []
    page.on('pageerror', (e) => errors.push(e))
    await page.goto('/')
    await expect(page.getByRole('combobox', { name: 'Model' })).toHaveValue('qwen3.5')
    await provide(page)
    expect(errors).toEqual([])
  },
  sent: async ({ request }, provide) => {
    await provide(async (path) => {
      const all: Request[] = await (await request.get(`${MOCK}/__requests`)).json()
      return all.filter((r) => r.path.startsWith(path))
    })
  },
})

export { expect }

export async function say(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Message' }).fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
}

/** chatList opens the drawer on phones; on wide screens the list is always there. */
export async function chatList(page: Page) {
  const show = page.getByRole('button', { name: 'Show chat list' })
  if (await show.isVisible()) await show.click()
  return page.getByRole('navigation', { name: 'Chats' })
}
