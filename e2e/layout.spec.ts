import type { Page } from '@playwright/test'
import { chatList, expect, say, test } from './fixtures'

async function fits(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  // Everything pressable is at least 44px; links inside prose are text.
  const small = await page
    .locator('button:visible, select:visible, summary:visible, input:visible')
    .evaluateAll((elements) =>
      elements
        .map((e) => ({ e, box: e.getBoundingClientRect() }))
        .filter(({ box }) => box.height < 44 || box.width < 44)
        .map(({ e }) => e.outerHTML.slice(0, 120)),
    )
  expect(small).toEqual([])
}

test('a long reply causes no sideways scrolling and the composer stays in view', async ({ app }) => {
  await say(app, 'how do I sort a list? '.repeat(8) + 'x'.repeat(200))
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  await expect(app.getByRole('textbox', { name: 'Message' })).toBeInViewport()
  await fits(app)
  await chatList(app)
  await fits(app)
})

test('settings and image options fit the screen', async ({ app }) => {
  await app.getByRole('button', { name: 'Settings' }).click()
  await fits(app)
  await app.getByRole('button', { name: 'Close settings' }).click()
  await app.getByRole('combobox', { name: 'Model' }).selectOption('z-image-turbo')
  await fits(app)
})

test('the chat list is a drawer on phones and a collapsible sidebar on desktop', async ({
  app,
  isMobile,
}) => {
  const list = app.getByRole('navigation', { name: 'Chats' })
  if (isMobile) {
    await expect(list).toHaveCount(0)
    await chatList(app)
    await expect(app.getByRole('dialog', { name: 'Chat list' })).toBeVisible()
    await app.keyboard.press('Escape')
    await expect(list).toHaveCount(0)
  } else {
    await expect(list).toBeVisible()
    await app.getByRole('button', { name: 'Hide chat list' }).click()
    await expect(list).toHaveCount(0)
  }
})
