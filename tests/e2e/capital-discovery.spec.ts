import { expect, test, type Page } from '@playwright/test'
import { capitalMapFeature, capitalMapProjection } from '../../src/map/capitalProjection'
import { createInitialState, openPack } from '../../src/domain/challenge'
import { DEFAULT_CONFIG } from '../../src/domain/config'
import { CAPITALS } from '../../src/data/capitals'
import { COUNTRY_BY_ID } from '../../src/data/countries'
import { loadWorld } from '../../src/data/world'
import { includeCapital } from './capital-coverage'

const NOW = Date.UTC(2026, 10, 8, 12)
test.beforeEach(async ({ page }, info) => {
  await page.clock.setFixedTime(NOW)
  const state = openPack(createInitialState(DEFAULT_CONFIG, NOW),
    [{ id: 'no', continent: 'europe', rarity: 'common' }], NOW, () => 0, DEFAULT_CONFIG)
  for (const c of CAPITALS) state.progress[c.countryId] = { stamps: 2, encounters: 2, unlockedAt: NOW }
  await page.addInitScript(({ state, de }) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', de ? 'de' : 'en')
    if (!localStorage.getItem('terradeck:save:v1')) localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, { state, de: info.project.name === 'iphone-16' })
})
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!))

async function openCard(page: Page, id = 'fr') {
  await page.locator('.card-button').filter({ has: page.locator('.card-continent', { hasText: `- ${id.toUpperCase()}` }) }).first().click()
  await page.locator('.explorer-card').click()
}
async function search(page: Page, id = 'fr') {
  await openCard(page, id)
  await page.locator('.capital-section button').click()
  await expect(page.locator('.capital-map-svg')).toBeVisible()
}
async function pin(page: Page, id: string, coordinates: readonly [number, number], zoomed = false) {
  const world = await loadWorld()
  const country = COUNTRY_BY_ID[id]!
  const feature = capitalMapFeature(world.mainland.get(country.mapName)!)
  const projection = capitalMapProjection(feature)
  const point = projection([...coordinates])!
  const svg = page.locator('.capital-search .capital-map-svg')
  if (zoomed) await page.locator('.capital-map .map-controls button').nth(0).click()
  await svg.scrollIntoViewIfNeeded()
  const transform = await svg.evaluate(el => {
    const { k, x, y } = (el as SVGSVGElement & { __zoom: { k: number; x: number; y: number } }).__zoom
    return { k, x, y }
  })
  const box = (await svg.boundingBox())!
  const position = {
    x: (point[0] * transform.k + transform.x) / 600 * box.width,
    y: (point[1] * transform.k + transform.y) / 480 * box.height,
  }
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await svg.tap({ position })
  else await svg.click({ position })
  await expect(page.locator('.capital-confirm')).toBeEnabled()
}

test('capital finder earns and retains the Expert stamp', async ({ page }) => {
  await page.goto('/#home')
  await page.locator('.capital-home-action').click()
  await page.locator('.capital-country').filter({ has: page.locator('img[src*="/fr"]') }).click()
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  await pin(page, 'fr', CAPITALS.find(c => c.countryId === 'fr')!.coordinates)
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-reward .stamp-stage.is-earned')).toBeVisible()
  await page.reload()
  await page.goto('/#collection')
  const france = page.locator('.card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: '- FR' }) })
  await expect(france.locator('.stamp-stage.is-earned')).toHaveCount(3)
})

test('home opens eligible countries and a miss spends while a hit keeps the remaining attempts', async ({ page }, info) => {
  await page.goto('/#home')
  await page.evaluate(now => {
    const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
    state.progress.es.stamps = 1
    state.capitals = { version: 1, day: '2026-11-08', used: 0, revision: 0, found: { de: now }, searches: {} }
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, NOW)
  await page.reload()
  await expect(page.locator('.capital-home-count')).toHaveText('5 / 5')
  await page.locator('.capital-home-action').click()
  await expect(page).toHaveURL(/#capital$/)
  await expect(page.locator('.capital-country')).toHaveCount(CAPITALS.length - 2)
  await expect(page.locator('.capital-country').filter({ has: page.locator('img[src*="/de"]') })).toHaveCount(0)
  await expect(page.locator('.capital-country').filter({ has: page.locator('img[src*="/es"]') })).toHaveCount(0)
  await page.locator('.capital-country').filter({ has: page.locator('img[src*="/fr"]') }).click()
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  await expect(page.locator('.capital-search-heading h2')).toHaveText(info.project.name === 'iphone-16' ? 'Paris finden' : 'Find Paris')
  await expect(page.locator('.capital-attempts')).toHaveText(info.project.name === 'iphone-16' ? '5 / 5 Versuche' : '5 / 5 attempts')
  await expect(page.locator('.capital-search progress')).toHaveCount(0)
  await expect(page.locator('.capital-search > p')).toHaveCount(0)
  await expect(page.locator('.capital-map-svg')).toHaveAttribute('aria-label', /Enter/)
  await page.locator('.capital-map-svg').click({ position: { x: 30, y: 30 } })
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-attempts')).toContainText('4 / 5')
  await pin(page, 'fr', CAPITALS.find(c => c.countryId === 'fr')!.coordinates)
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-reward')).toBeVisible()
  expect((await saved(page)).capitals.used).toBe(1)
  expect((await saved(page)).capitals.legacyV1.version).toBe(1)
  await page.locator('.capital-search > .btn--ghost').click()
  await expect(page.locator('.capital-country')).toHaveCount(CAPITALS.length - 3)
  await page.locator('.capital-countries .atlas-back').click()
  await expect(page.locator('.capital-home-count')).toHaveText('4 / 5')
})

test('hidden reward unlocks on a precise hit and persists in card/atlas without altering the challenge', async ({ page }, info) => {
  await page.goto('/#collection')
  const before = await saved(page)
  const france = page.locator('.card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: '- FR' }) })
  await expect(france.locator('.stamp-stage')).toHaveCount(3)
  await expect(france.locator('.stamp-stage.is-earned')).toHaveCount(2)
  await openCard(page)
  await expect(page.locator('.capital-reward')).toHaveCount(0)
  await expect(page.locator('.capital-section img')).toHaveCount(0)
  await expect(page.locator('.capital-map--locator')).toHaveCount(0)
  await expect(page.locator('.capital-card-link')).toHaveText(info.project.name === 'iphone-16' ? 'Paris finden→' : 'Find Paris→')
  await page.locator('.capital-section button').click()
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  await pin(page, 'fr', CAPITALS.find(c => c.countryId === 'fr')!.coordinates, true)
  const zoomBefore = await page.locator('.capital-map-svg').evaluate(el =>
    (el as SVGSVGElement & { __zoom: { k: number } }).__zoom.k)
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-reward')).toBeVisible()
  await expect(page.locator('.capital-reward .stamp-stage.is-earned')).toContainText(info.project.name === 'iphone-16' ? 'Experte' : 'Expert')
  await expect(page.locator('.capital-badge')).toHaveCount(0)
  await expect.poll(() => page.locator('.capital-reward img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.capital-search .capital-pin--correct')).toHaveCount(1)
  await expect(page.locator('.capital-search .capital-target')).toHaveCount(1)
  expect(await page.locator('.capital-map-svg').evaluate(el =>
    (el as SVGSVGElement & { __zoom: { k: number } }).__zoom.k)).toBe(zoomBefore)
  expect((await saved(page)).capitals.used).toBe(0)
  expect((await saved(page)).activeChallenge).toEqual(before.activeChallenge)
  expect((await saved(page)).progress).toEqual(before.progress)
  await page.reload()
  await expect(france.locator('.stamp-stage.is-earned')).toHaveCount(3)
  await openCard(page)
  await expect(page.locator('.capital-card-link')).toHaveText(info.project.name === 'iphone-16' ? 'Paris · Stadt ansehen→' : 'Paris · View city→')
  await expect(page.locator('.capital-reward')).toHaveCount(0)
  await page.locator('.capital-card-link').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.capital-reward')).toBeVisible()
  await expect(page.locator('.capital-city-view .capital-photo-button')).toBeVisible()
  await page.locator('.capital-city-view .capital-photo-button').click()
  await expect(page.locator('.capital-photo-dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.capital-photo-dialog')).toHaveCount(0)
  await expect(page.locator('.capital-reward')).toBeVisible()
  await expect(page.locator('.capital-photo-button')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.capital-city-view')).toHaveCount(0)
  await expect(page.locator('.country-notes')).toBeVisible()
  await expect(page.locator('.capital-card-link')).toBeFocused()
})

test('misses resume, five shared attempts exhaust and UTC refill preserves the search', async ({ page }, info) => {
  await page.goto('/#collection')
  await search(page)
  const svg = page.locator('.capital-map-svg')
  for (let i = 0; i < 5; i++) {
    await svg.click({ position: { x: 30, y: 30 } })
    await expect(page.locator('.capital-confirm')).toBeEnabled()
    await page.locator('.capital-confirm').click()
    await expect.poll(async () => (await saved(page)).capitals.used).toBe(i + 1)
    await expect(page.locator('.capital-direction')).toBeVisible()
    await expect(page.locator('.capital-reward')).toHaveCount(0)
  }
  await expect(page.locator('.capital-confirm')).toBeDisabled()
  await expect(page.locator('.capital-search > p')).toHaveCount(0)
  await expect(page.locator('.capital-attempts')).toHaveClass(/capital-attempts--empty/)
  const refillLabel = info.project.name === 'iphone-16'
    ? 'Auffüllen 09.11.2026 · 00:00 UTC'
    : 'Refill Nov 9, 2026 · 00:00 UTC'
  await expect(page.locator('.capital-confirm')).toContainText(refillLabel)
  await expect(page.locator('.capital-attempts')).toHaveAttribute('aria-label', new RegExp(refillLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  await page.clock.setFixedTime(NOW - 86400000)
  await expect(page.locator('.capital-confirm')).toContainText(refillLabel)
  const old = (await saved(page)).capitals
  await page.reload()
  await search(page, 'de')
  await expect(page.locator('.capital-attempts')).toContainText('0 / 5')
  await page.locator('.capital-search > .btn--ghost').click()
  await page.locator('.modal-body > button').click()
  await search(page)
  await expect(page.locator('.capital-direction')).toBeVisible()
  expect((await saved(page)).capitals).toEqual(old)
  await page.clock.setFixedTime(NOW + 86400000)
  await expect(page.locator('.capital-attempts')).toContainText('5 / 5')
  await expect(page.locator('.capital-attempts')).not.toHaveClass(/capital-attempts--empty/)
  await page.locator('.capital-map-svg').click({ position: { x: 35, y: 35 } })
  await expect(page.locator('.capital-confirm')).toBeEnabled()
})

test('debug home refills saved capital attempts without resetting searches', async ({ page }, info) => {
  await page.goto('/debug#home')
  const original = { version: 2, day: '2026-11-08', used: 5, revision: 4,
    found: { de: NOW }, searches: { fr: { pin: [2, 48], lastMiss: [2, 48], confirmed: true, note: 'keep' } }, extra: 'keep' }
  await page.evaluate(capitals => {
    const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
    state.capitals = capitals
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, original)
  await page.reload()
  await expect(page.locator('.capital-home-count')).toHaveText('0 / 5')
  const refill = page.locator('.capital-debug-refill')
  await expect(refill).toHaveText(info.project.name === 'iphone-16' ? 'Hauptstadtversuche auffüllen' : 'Refill capital attempts')
  await expect(page.locator('.capital-home-action')).toBeDisabled()
  await refill.click()
  await expect(page.locator('.capital-home-count')).toHaveText('5 / 5')
  await expect(page.locator('.capital-home-action')).toBeEnabled()
  await expect(refill).toBeDisabled()
  expect((await saved(page)).capitals).toEqual({ ...original, used: 0, revision: 5 })
  await page.reload()
  await expect(page.locator('.capital-home-count')).toHaveText('5 / 5')
  expect((await saved(page)).capitals).toEqual({ ...original, used: 0, revision: 5 })
  await page.goto('/#home')
  await expect(page.locator('.capital-debug-refill')).toHaveCount(0)
})

const coveredCapitals = CAPITALS.filter(capital => includeCapital(capital.countryId))
for (let start = 0; start < coveredCapitals.length; start += 30) {
  test(`capital maps ${start + 1}-${Math.min(start + 30, coveredCapitals.length)} and rewards use bundled local assets`, async ({ page, context }, info) => {
    test.setTimeout(240_000)
    await page.goto('/#collection')
    for (const c of coveredCapitals.slice(start, start + 30)) {
      if (c.countryId === CAPITALS[5]!.countryId) await page.clock.setFixedTime(NOW + 86400000)
      await search(page, c.countryId)
      await expect(page.locator('.capital-land')).toHaveAttribute('d', /M/)
      await expect(page.locator('.capital-river[d*="M"]').first()).toHaveCount(1)
      await pin(page, c.countryId, c.coordinates)
      await page.locator('.capital-confirm').click()
      await expect(page.locator('.capital-reward img')).toBeVisible()
      await expect.poll(() => page.locator('.capital-reward img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      const src = await page.locator('.capital-reward img').getAttribute('src')
      expect(src).toMatch(/^\/capitals\//)
      await expect(page.locator('.capital-city-notes > p')).toHaveCount(2)
      await expect(page.locator('.capital-city-stats dd')).toHaveCount(2)
      await expect(page.locator('.capital-reward figcaption')).toHaveText(c.photoCaption[info.project.name === 'iphone-16' ? 'de' : 'en'])
      const mapLink = page.locator('.capital-reward .capital-map-link')
      await expect(mapLink).toHaveAttribute('href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.coordinates[1]},${c.coordinates[0]}`)}`)
      await page.locator('.modal-body > button').click()
    }
    if (start === 0) {
      await context.setOffline(true)
      await openCard(page, CAPITALS[5]!.countryId)
      await page.locator('.capital-card-link').click()
      await expect(page.locator('.capital-reward')).toBeVisible()
      await expect(page.locator('.capital-map--locator .capital-pin')).toHaveCount(1)
      await expect(page.locator('.capital-map--locator .capital-map-attribution')).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
      await expect(page.locator('.capital-map--locator .capital-map-attribution')).toBeVisible()
    }
  })
}

test('unsupported capital data stays unchanged while other collected cards remain available', async ({ page }) => {
  await page.goto('/#collection')
  const unknown = { version: 9, future: { untouched: true } }
  await page.evaluate(capitals => {
    const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
    state.capitals = capitals
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, unknown)
  await page.reload()
  await expect(page.locator('.card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: '- FR' }) }).locator('.stamp-stage').last()).toHaveAttribute('aria-label', /unavailable|nicht verfügbar/)
  await openCard(page)
  await expect(page.locator('.capital-section [role="alert"]')).toBeVisible()
  await expect(page.locator('.capital-section button')).toHaveCount(0)
  expect((await saved(page)).capitals).toEqual(unknown)
})

test('Expert is shown only for supported capitals and reflects saved discoveries, not old stamp counts', async ({ page }, info) => {
  await page.goto('/#collection')
  await page.evaluate(now => {
    const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
    state.progress.fr.stamps = 3
    state.progress.id = { stamps: 2, encounters: 2, unlockedAt: now }
    state.capitals = { version: 1, day: '2026-11-08', used: 1, revision: 1, found: { de: now }, searches: {}, extra: 'preserved' }
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, NOW)
  await page.reload()
  const card = (code: string) => page.locator('.card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: `- ${code}` }) })
  const expertName = info.project.name === 'iphone-16' ? 'Experte' : 'Expert'
  await expect(card('FR').locator('.stamp-stage')).toHaveCount(3)
  await expect(card('FR').locator('.stamp-stage.is-earned')).toHaveCount(2)
  await expect(card('FR').locator('.stamp-stage').last()).toContainText(expertName)
  await expect(card('DE').locator('.stamp-stage.is-earned')).toHaveCount(3)
  await expect(card('ID').locator('.stamp-stage')).toHaveCount(2)
  for (const code of ['FR', 'DE', 'ID']) {
    expect(await card(code).evaluate(element => {
      const card = element.querySelector('.card')!.getBoundingClientRect()
      const row = element.querySelector('.stamp-row')!.getBoundingClientRect()
      return row.left >= card.left && row.right <= card.right && row.bottom <= card.bottom
    })).toBe(true)
  }
  await card('DE').click()
  await expect(page.locator('.modal .card-stamps .stamp-stage.is-earned')).toHaveCount(3)
  await expect(page.locator('.modal .card-stamps .stamp-stage').last()).toContainText(expertName)
  expect((await saved(page)).progress.fr.stamps).toBe(3)
  expect((await saved(page)).capitals.extra).toBe('preserved')
})

test('two tabs and double confirmation spend only one attempt for the same pin', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop', 'Cross-tab persistence is viewport-independent')
  await page.goto('/#collection')
  await search(page)
  await page.locator('.capital-map-svg').click({ position: { x: 30, y: 30 } })
  await expect(page.locator('.capital-confirm')).toBeEnabled()
  const second = await context.newPage()
  await second.clock.setFixedTime(NOW)
  await second.goto('/#collection')
  await search(second)
  await expect(second.locator('.capital-confirm')).toBeEnabled()
  await Promise.all([page, second].map(tab => tab.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>('.capital-confirm')!
    button.click()
    button.click()
  })))
  await expect.poll(async () => (await saved(page)).capitals.used).toBe(1)
  await expect(page.locator('.capital-confirm')).toBeDisabled()
  await expect(second.locator('.capital-confirm')).toBeDisabled()
  await second.close()
})

test('a failed durable write leaves the pin retryable without spending an attempt', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Storage failure handling is viewport-independent')
  await page.goto('/#collection')
  await search(page)
  await pin(page, 'fr', CAPITALS.find(c => c.countryId === 'fr')!.coordinates)
  const before = (await saved(page)).capitals
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'terradeck:save:v1') throw new DOMException('Full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-search [role="alert"]')).toBeVisible()
  await expect(page.locator('.capital-reward')).toHaveCount(0)
  expect((await saved(page)).capitals).toEqual(before)
  await expect(page.locator('.capital-confirm')).toBeEnabled()
})

test('newly unlocked card backs offer the search without dismissing the normal result', async ({ page }) => {
  await page.goto('/#collection')
  await page.evaluate(now => {
    const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
    state.activeChallenge = { countryId: 'fr', startedAt: now, step: 'result', continentAnswer: 'europe',
      countryAnswer: 'fr', outcome: 'stamp', unlocked: true }
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, NOW)
  await page.goto('/#home')
  await page.reload()
  await page.locator('.home-pack > .btn--primary').click()
  await page.locator('.sheet .btn--primary').click()
  await expect(page.locator('.unlock.is-flipped')).toBeVisible()
  await page.locator('.unlock .card-turn-button').click()
  await page.locator('.unlock .capital-section button').click()
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  await pin(page, 'fr', CAPITALS.find(c => c.countryId === 'fr')!.coordinates)
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-reward')).toBeVisible()
  expect((await saved(page)).activeChallenge.step).toBe('result')
  await page.locator('.capital-search > .btn--ghost').click()
  await expect(page.locator('.unlock .capital-card-link')).toBeFocused()
  await page.locator('.unlock .capital-card-link').click()
  await expect(page.locator('.unlock .capital-city-view .capital-reward')).toBeVisible()
  await page.locator('.unlock .capital-city-view > button').click()
  await expect(page.locator('.unlock .capital-card-link')).toBeFocused()
  await page.locator('.unlock-actions .btn--primary').click()
  await expect(page.locator('.home-pack')).toBeVisible()
  expect((await saved(page)).activeChallenge).toBeNull()
  expect((await saved(page)).capitals.found.fr).toBe(NOW)
})
