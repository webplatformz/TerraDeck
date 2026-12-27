import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'

test('completed example restores and displays finished gameplay', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The backup flow is already covered on desktop and phone.')
  await page.addInitScript(() => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
  })
  await page.goto('/#about')
  await page.getByText('Backup & restore', { exact: true }).click()
  await page.locator('input[type=file]').setInputFiles(resolve('tests/fixtures/backups/completed-player.json'))
  await expect(page.getByText('168 collected countries', { exact: true })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Restore backup' }).click()])
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Collection' }).click()
  await expect(page.locator('.collection h1')).toContainText('168 / 168')
  const france = page.locator('.card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: '- FR' }) })
  await expect(france.locator('.stamp-stage.is-earned')).toHaveCount(3)
  await page.goto('/#achievements')
  await expect(page.locator('.achievement-badge.is-earned')).toHaveCount(27)
  await page.goto('/#training')
  await expect(page.getByText('Continent complete', { exact: true })).toBeVisible()
  await page.goto('/#daily/2026-10-29')
  await expect(page.locator('.tour-summary')).toContainText('5/5')
})
