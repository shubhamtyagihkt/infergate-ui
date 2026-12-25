import { chatList, expect, say, test } from './fixtures'

test('a picture made in chat is shown, downloadable and saved', async ({ app }) => {
  await say(app, 'draw a lighthouse')
  const picture = app.getByRole('img', { name: 'a lighthouse at dusk' })
  await expect(picture).toBeVisible()
  await expect(app.getByRole('list', { name: 'Tools' })).toContainText('Image ready')
  const download = app.waitForEvent('download')
  await app.getByRole('link', { name: 'Download' }).click()
  expect((await download).suggestedFilename()).toBe('infergate-42.png')

  await app.reload()
  const list = await chatList(app)
  await list.getByRole('button', { name: 'draw a lighthouse', exact: true }).click()
  await expect(picture).toHaveAttribute('src', /^\/api\/chats\//)
  await expect(app.getByRole('button', { name: 'Use seed 42' })).toBeVisible()
})

test('an image model keeps the seed for a follow-up', async ({ app, sent }) => {
  await app.getByRole('combobox', { name: 'Model' }).selectOption('z-image-turbo')
  await app.getByRole('combobox', { name: 'Follow-ups' }).selectOption('append')
  await app.getByRole('textbox', { name: 'Seed' }).fill('7')
  await say(app, 'a boat')
  await expect(app.getByRole('img', { name: 'a boat' })).toBeVisible()
  await app.getByRole('textbox', { name: 'Seed' }).fill('')
  await say(app, 'at night')
  await expect(app.getByRole('img', { name: 'a boat, at night' })).toBeVisible()
  await expect(app.getByRole('button', { name: 'Use seed 7' })).toHaveCount(2)
  expect(await sent('/v1/images/generations')).toHaveLength(2)
})
