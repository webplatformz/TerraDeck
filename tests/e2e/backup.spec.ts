import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

test('download, preview, reject, cancel and restore a backup', async ({ page }, info) => {
  const de = info.project.name === 'iphone-16'
  const fixture = (name: string) => resolve(`tests/fixtures/backups/${name}.json`)
  await page.addInitScript(german => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', german ? 'de' : 'en')
  }, de)
  await page.goto('/#about')
  await page.getByText(de ? 'Sichern & wiederherstellen' : 'Backup & restore', { exact: true }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: de ? 'Sicherung herunterladen' : 'Download backup' }).click()
  const download = await downloadPromise
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(exported.format).toBe('terradeck-backup')
  expect(exported.version).toBe(1)
  expect(exported.main.schemaVersion).toBe(1)
  const before = await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))
  const input = page.locator('input[type=file]')
  for (const invalid of ['invalid', 'unsupported-version']) {
    await input.setInputFiles(fixture(invalid))
    await expect(page.getByRole('status').filter({ hasText: de ? 'ungültig' : 'invalid' })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe(before)
  }
  await input.setInputFiles(fixture('in-progress'))
  await expect(page.getByRole('heading', { name: de ? 'Vorschau der Sicherung' : 'Backup preview' })).toBeVisible()
  await expect(page.getByText(de ? 'Enthält eine laufende Herausforderung.' : 'Contains an in-progress challenge.')).toBeVisible()
  const restore = page.getByRole('button', { name: de ? 'Sicherung wiederherstellen' : 'Restore backup' })
  page.once('dialog', dialog => dialog.dismiss())
  await restore.click()
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe(before)
  page.once('dialog', dialog => dialog.accept())
  await Promise.all([page.waitForEvent('load'), restore.click()])
  await expect.poll(async () => page.evaluate(() => {
    const raw = localStorage.getItem('terradeck:save:v1')
    return raw ? JSON.parse(raw).activeChallenge?.countryId : null
  })).toBe('fr')
  await expect.poll(async () => page.evaluate(() => {
    const raw = localStorage.getItem('terradeck:continent-training:v1')
    return raw ? JSON.parse(raw).session.placedIds : null
  })).toEqual(['fr', 'de'])
  await expect(page.locator('.app')).toBeVisible()
})

test('startup recovers an interrupted restore before loading progress', async ({ page }) => {
  const saved = JSON.parse(await readFile(resolve('tests/fixtures/backups/in-progress.json'), 'utf8'))
  await page.addInitScript(saved => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
    localStorage.setItem('terradeck:backup:recovery:v1', JSON.stringify({
      main: JSON.stringify(saved.main), training: JSON.stringify(saved.training),
    }))
    localStorage.setItem('terradeck:save:v1', '{"partial":true}')
    localStorage.removeItem('terradeck:continent-training:v1')
  }, saved)
  await page.goto('/#about')
  await expect(page.getByText('Backup & restore', { exact: true })).toBeVisible()
  const result = await page.evaluate(() => ({
    main: JSON.parse(localStorage.getItem('terradeck:save:v1')!),
    training: JSON.parse(localStorage.getItem('terradeck:continent-training:v1')!),
    journal: localStorage.getItem('terradeck:backup:recovery:v1'),
  }))
  expect(result.main.activeChallenge.countryId).toBe('fr')
  expect(result.training.session.placedIds).toEqual(['fr', 'de'])
  expect(result.journal).toBeNull()
})
