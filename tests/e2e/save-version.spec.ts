import { expect, test } from '@playwright/test'

test('newer main progress is preserved and reported instead of reset', async ({ page }, info) => {
  const future = JSON.stringify({ schemaVersion: 2, future: { progress: 'preserve' } })
  await page.addInitScript(({ future, german }) => {
    localStorage.setItem('terradeck:lang', german ? 'de' : 'en')
    localStorage.setItem('terradeck:save:v1', future)
  }, { future, german: info.project.name === 'iphone-16' })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText(info.project.name === 'iphone-16' ? 'neueren Version' : 'newer version')
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe(future)
  await page.reload()
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe(future)
})
