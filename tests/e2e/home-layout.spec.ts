import { expect, test } from '@playwright/test'
import { continentTrainingCountryIds, CONTINENT_TRAINING_STORAGE_KEY } from '../../src/domain/continentTraining'
import { createInitialState } from '../../src/domain/challenge'
import { DEFAULT_CONFIG } from '../../src/domain/config'

test('home tiles follow the compact and wide-screen priority order', async ({ page }) => {
  const placedIds = continentTrainingCountryIds('europe').slice(0, 12)
  await page.addInitScript(() => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
  })
  await page.addInitScript(({ key, placedIds }) => {
    localStorage.setItem(key, JSON.stringify({
      version: 1,
      session: { continent: 'europe', placedIds, streak: placedIds.length },
    }))
  }, { key: CONTINENT_TRAINING_STORAGE_KEY, placedIds })
  await page.goto('/')
  await expect(page.locator('.training-home')).toBeVisible()

  for (const width of [393, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const positions = await page.evaluate(() => {
      const bounds = (selector: string) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect()
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
      }
      return {
        pack: bounds('.home-pack'),
        tour: bounds('.daily-panel'),
        progress: bounds('.home-progress'),
        training: bounds('.training-home'),
        achievements: bounds('.link-achievements'),
        about: bounds('.link-about'),
      }
    })

    expect(positions.tour.y).toBeGreaterThanOrEqual(positions.pack.y)
    await expect(page.locator('.training-home-heading h2')).toHaveText('Europe Training')
    await expect(page.locator('.training-home-count')).toHaveText('12 / 37 countries')
    await expect(page.locator('.training-home-count strong')).toHaveCSS('font-size', '22.4px')
    await expect(page.locator('.training-home-hint')).toHaveText('Continue your training')
    await expect(page.locator('.training-home [role="progressbar"]')).toHaveAttribute('aria-valuenow', '12')
    if (width < 768) {
      expect(positions.tour.y).toBeGreaterThan(positions.pack.y + positions.pack.height - 1)
      expect(Math.abs(positions.progress.x - positions.training.x)).toBeLessThan(2)
      expect(positions.training.y).toBeGreaterThan(positions.progress.y)
      expect(Math.abs(positions.achievements.y - positions.about.y)).toBeLessThan(2)
      expect(positions.achievements.y).toBeGreaterThan(positions.training.y)
      expect(positions.achievements.x).toBeLessThan(positions.about.x)
    } else {
      expect(Math.abs(positions.pack.y - positions.tour.y)).toBeLessThan(2)
      expect(Math.abs(positions.progress.y - positions.training.y)).toBeLessThan(2)
      expect(positions.progress.y).toBeGreaterThan(positions.tour.y)
      expect(positions.progress.x).toBeLessThan(positions.training.x)
      expect(Math.abs(positions.achievements.y - positions.about.y)).toBeLessThan(2)
      expect(positions.achievements.y).toBeGreaterThan(positions.progress.y)
      expect(positions.achievements.x).toBeLessThan(positions.about.x)
      expect(Math.abs(positions.progress.height - positions.training.height)).toBeLessThan(1)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('training tile invites a new session without showing empty progress', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
  })
  await page.goto('/')

  const tile = page.locator('.training-home')
  await expect(tile.locator('.training-home-heading h2')).toHaveText('Continent Training')
  await expect(tile.locator('.training-home-teaser')).toHaveText('See a continent come together.')
  await expect(tile.locator('.training-home-hint')).toHaveText('Choose a continent to begin.')
  await expect(tile.getByRole('progressbar')).toHaveCount(0)
  const [trainingHeight, progressHeight] = await Promise.all([
    tile.evaluate(element => element.getBoundingClientRect().height),
    page.locator('.home-progress').evaluate(element => element.getBoundingClientRect().height),
  ])
  expect(Math.abs(trainingHeight - progressHeight)).toBeLessThan(2)
})

test('capital access shows localized current attempts and disabled availability', async ({ page }, info) => {
  const german = info.project.name === 'iphone-16'
  await page.addInitScript((language) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', language)
  }, german ? 'de' : 'en')
  await page.goto('/')

  const tile = page.locator('.capital-home')
  await expect(tile.getByRole('heading')).toHaveText(german ? 'Hauptstadt-Entdeckung' : 'Capital discovery')
  await expect(tile.locator('.capital-home-counter')).toContainText(german ? 'Versuche übrig' : 'attempts left')
  await expect(tile.locator('.capital-home-count')).toHaveText('5 / 5')
  await expect(tile.locator('.capital-home-status')).toContainText(german ? 'Entdecker-Land' : 'Explorer countries')
  await expect(tile.getByRole('button')).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('capital home reflects stored usage, refill and incompatible data without modifying it', async ({ page }) => {
  const now = Date.UTC(2026, 10, 8, 12)
  await page.clock.setFixedTime(now)
  const state = createInitialState(DEFAULT_CONFIG, now)
  state.progress.fr = { stamps: 2, encounters: 2, unlockedAt: now }
  const capitalData = { version: 1, day: '2026-11-08', used: 2, revision: 1, found: {}, searches: {} }
  await page.addInitScript(({ state, capitalData }) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
    if (!localStorage.getItem('terradeck:save:v1')) {
      localStorage.setItem('terradeck:save:v1', JSON.stringify({ ...state, capitals: capitalData }))
    }
  }, { state, capitalData })
  await page.goto('/')
  const tile = page.locator('.capital-home')
  await expect(tile.locator('.capital-home-count')).toHaveText('3 / 5')
  await expect(tile.locator('.capital-home-status')).toHaveCount(0)
  await expect(tile.getByRole('button')).toBeEnabled()

  for (const [data, count, status] of [
    [{ ...capitalData, used: 5 }, '0 / 5', 'Daily refill in 12:00:00'],
    [{ ...capitalData, day: '2026-11-07', used: 5 }, '5 / 5', ''],
    [{ version: 99, extra: 'preserve' }, '', 'unsupported version'],
  ] as const) {
    await page.evaluate(data => {
      const state = JSON.parse(localStorage.getItem('terradeck:save:v1')!)
      state.capitals = data
      localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
    }, data)
    await page.reload()
    if (count) await expect(tile.locator('.capital-home-count')).toHaveText(count)
    else await expect(tile.locator('.capital-home-count')).toHaveCount(0)
    if (status) await expect(tile.locator('.capital-home-status')).toContainText(status)
    else await expect(tile.locator('.capital-home-status')).toHaveCount(0)
    if (count === '5 / 5') await expect(tile.getByRole('button')).toBeEnabled()
    else await expect(tile.getByRole('button')).toBeDisabled()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!).capitals)).toEqual(data)
  }
})

test('capital home is disabled when all supported Explorer capitals are found', async ({ page }) => {
  const now = Date.UTC(2026, 10, 8, 12)
  await page.clock.setFixedTime(now)
  const state = createInitialState(DEFAULT_CONFIG, now)
  state.progress.fr = { stamps: 2, encounters: 2, unlockedAt: now }
  await page.addInitScript(({ state, now }) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', 'en')
    localStorage.setItem('terradeck:save:v1', JSON.stringify({
      ...state, capitals: { version: 2, day: '2026-11-08', used: 0, revision: 1, found: { fr: now }, searches: {} },
    }))
  }, { state, now })
  await page.goto('/')
  const tile = page.locator('.capital-home')
  await expect(tile.locator('.capital-home-count')).toHaveText('5 / 5')
  await expect(tile.locator('.capital-home-status')).toContainText('No Explorer countries')
  await expect(tile.getByRole('button')).toBeDisabled()
  await page.goto('/#capital')
  await expect(page.locator('.capital-country')).toHaveCount(0)
  await expect(page.locator('.capital-countries')).toContainText('No Explorer countries')
})
