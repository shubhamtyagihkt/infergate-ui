import { expect, say, test } from './fixtures'

test('settings reach the request and the theme applies', async ({ app, sent }) => {
  await app.getByRole('button', { name: 'Thinking' }).click()
  await app.getByRole('button', { name: 'Settings' }).click()
  const sheet = app.getByRole('dialog', { name: 'Settings' })
  await sheet.getByRole('textbox', { name: 'System prompt' }).fill('be brief')
  await sheet.getByRole('slider').fill('0.4')
  await sheet.getByRole('combobox', { name: 'Theme' }).selectOption('dark')
  await expect(app.locator('html')).toHaveAttribute('data-theme', 'dark')
  await app.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await say(app, 'hello')
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  const [request] = await sent('/v1/agent/chat')
  expect(request.body).toMatchObject({ reasoning_effort: 'none', temperature: 0.4 })
  expect(request.body).not.toHaveProperty('location')
})

test('location is sent only after being turned on, and is not saved', async ({
  app,
  context,
  sent,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 12.34567, longitude: 45.6789 })
  const toggle = app.getByRole('button', { name: 'Use my location' })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await say(app, 'weather?')
  await expect(app.getByRole('list', { name: 'Tools' })).toContainText('Weather checked')
  await app.getByText('Reasoning').click()
  await expect(app.getByText('The user wants the local forecast.')).toBeVisible()
  await expect(app.getByRole('button', { name: 'Send' })).toBeVisible()
  const [request] = await sent('/v1/agent/chat')
  expect(request.body?.location).toEqual({ lat: 12.35, lon: 45.68 })
  const saves = (await sent('/api/chats/')).filter((r) => r.method === 'PUT')
  expect(JSON.stringify(saves)).not.toContain('12.3')
})

test('a denied location turns the toggle off', async ({ app, page }) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_, fail) =>
      fail!({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError)
  })
  await app.reload()
  const toggle = app.getByRole('button', { name: 'Use my location' })
  await toggle.click()
  await expect(app.getByText('Location is blocked.', { exact: false })).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})
