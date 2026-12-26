import { expect, test } from '@playwright/test'

test('capital coverage FAQ is localized under included places', async ({ page }, info) => {
  const german = info.project.name === 'iphone-16'
  await page.addInitScript(de => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', de ? 'de' : 'en')
  }, german)
  await page.goto('/#about/capital')
  const entry = page.locator('#help-capital')
  await expect(entry).toHaveAttribute('open', '')
  await expect(entry.locator('summary')).toHaveText(german
    ? 'Welche Hauptstädte kann ich finden?+'
    : 'Which capitals can I find?+')
  await expect(entry).toContainText(german ? 'aus Spielbarkeitsgründen' : 'omitted for playability')
  await expect(entry).toContainText(german ? 'unklar ist oder sich im Wandel befindet' : 'unclear or in transition')
  await expect(entry.locator('xpath=..')).toHaveAttribute('aria-labelledby', 'help-places')
})
