import { chatList, expect, say, test } from './fixtures'

test('streams markdown, saves the chat and reopens it', async ({ app }) => {
  await expect(app.getByRole('heading', { name: 'What can I help with?' })).toBeVisible()
  await say(app, 'how do I sort a list?')
  await expect(app.getByRole('heading', { name: 'Sorting a list' })).toBeVisible()
  await expect(app.getByRole('link', { name: 'the docs' })).toBeVisible()
  await app.getByRole('button', { name: 'Copy' }).click()
  await expect(app.getByRole('button', { name: /Copied|Copy failed/ })).toBeVisible()

  await app.reload()
  const list = await chatList(app)
  await list.getByRole('button', { name: 'how do I sort a list?', exact: true }).click()
  await expect(app.getByRole('heading', { name: 'Sorting a list' })).toBeVisible()
})

test('deletes a chat', async ({ app }) => {
  await say(app, 'hello')
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  const list = await chatList(app)
  await list.getByRole('button', { name: 'Delete chat hello' }).click()
  await expect(list.getByRole('button', { name: 'hello', exact: true })).toHaveCount(0)
})

test('Stop ends a reply and keeps what arrived', async ({ app }) => {
  await say(app, 'be slow')
  await expect(app.getByText('This reply starts')).toBeVisible()
  await app.getByRole('button', { name: 'Stop' }).click()
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  await expect(app.getByText('This reply starts')).toBeVisible()
  await expect(app.getByRole('alert')).toHaveCount(0)
})

test('shows a failed reply', async ({ app }) => {
  await say(app, 'please fail')
  await expect(app.getByRole('alert')).toHaveText('the model backend is down')
})

test('incognito never touches the history API', async ({ app, sent }) => {
  const list = await chatList(app)
  await list.getByRole('button', { name: 'New incognito chat' }).click()
  await expect(app.getByRole('heading', { name: 'You are incognito' })).toBeVisible()
  const before = (await sent('/api')).length
  await say(app, 'draw something private')
  await expect(app.getByRole('img', { name: 'a lighthouse at dusk' })).toBeVisible()
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  expect(await sent('/api')).toHaveLength(before)
})

test('Enter sends on a keyboard and adds a line on a touch screen', async ({ app, isMobile }) => {
  const box = app.getByRole('textbox', { name: 'Message' })
  await box.fill('hello')
  await box.press('Enter')
  if (isMobile) await expect(box).toHaveValue('hello\n')
  else await expect(app.getByRole('article', { name: 'You' })).toHaveText('hello')
})
