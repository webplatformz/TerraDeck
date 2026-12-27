import { expect, test } from '@playwright/test'

test('settings brings language, backups and help together without changing progress', async ({ page }, info) => {
  const german = info.project.name === 'iphone-16'
  await page.addInitScript(language => {
    localStorage.setItem('terradeck:project-notice', '1')
    if (!localStorage.getItem('terradeck:lang')) localStorage.setItem('terradeck:lang', language)
  }, german ? 'de' : 'en')
  await page.goto('/')
  await expect(page.locator('.home .lang-select')).toHaveCount(0)
  const before = await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))
  await page.locator('.link-about').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(german ? 'Einstellungen' : 'Settings')
  await expect(page.getByRole('heading', { name: german ? 'Spielanleitung & FAQ' : 'How to play & FAQ' })).toBeVisible()
  await page.locator('.settings-backup summary').click()
  await expect(page.locator('.settings-backup input[type=file]')).toBeVisible()
  await page.getByLabel(german ? 'Sprache' : 'Language').selectOption(german ? 'en' : 'de')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(german ? 'Settings' : 'Einstellungen')
  await expect(page.locator('html')).toHaveAttribute('lang', german ? 'en' : 'de')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(german ? 'Settings' : 'Einstellungen')
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe(before)
  for (const width of [320, 393, 768, 1280]) {
    await page.setViewportSize({ width, height: 852 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const tab = page.locator('.tab.is-active')
    expect(await tab.evaluate(element => {
      const bounds = element.getBoundingClientRect()
      const label = element.querySelector('span')!.getBoundingClientRect()
      return label.left >= bounds.left - 1 && label.right <= bounds.right + 1
    })).toBe(true)
  }
})

test('demo mode keeps backups unavailable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('terradeck:project-notice', '1'))
  await page.goto('/?demo#about')
  await expect(page.locator('.settings-language')).toBeVisible()
  await expect(page.locator('.settings-backup')).toHaveCount(0)
})
