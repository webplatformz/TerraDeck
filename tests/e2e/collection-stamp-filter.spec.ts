import { expect, test } from '@playwright/test'
import { createInitialState } from '../../src/domain/challenge'
import { DEFAULT_CONFIG } from '../../src/domain/config'
import { COUNTRIES } from '../../src/data/countries'

test('stamp and continent filters combine using displayed mastery and Expert status', async ({ page }, info) => {
  const german = info.project.name === 'iphone-16'
  const now = Date.UTC(2026, 10, 8, 12)
  const state = createInitialState(DEFAULT_CONFIG, now)
  state.progress = {
    fr: { stamps: 0, encounters: 1, unlockedAt: null },
    it: { stamps: 1, encounters: 1, unlockedAt: null },
    no: { stamps: 2, encounters: 2, unlockedAt: now },
    es: { stamps: 3, encounters: 3, unlockedAt: now },
    de: { stamps: 2, encounters: 2, unlockedAt: now },
    jp: { stamps: 2, encounters: 2, unlockedAt: now },
    li: { stamps: 1, encounters: 1, unlockedAt: null },
  }
  state.capitals = { version: 2, day: '2026-11-08', used: 0, revision: 1, found: { de: now }, searches: {} }
  await page.addInitScript(({ state, german }) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', german ? 'de' : 'en')
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, { state, german })
  await page.clock.setFixedTime(now)
  await page.goto('/#collection')
  const filters = page.getByRole('group', { name: german ? 'Nach Sammelstufe filtern' : 'Filter by collection level' })
  const labels = german ? ['Ohne Stufe', 'Besucher', 'Entdecker', 'Experte'] : ['No level', 'Visitor', 'Explorer', 'Expert']
  const choose = async (count: number) => filters.getByRole('button', {
    name: labels[count],
    exact: true,
  }).click()
  const cards = page.locator('.collection > .card-grid .card-button')
  const card = (code: string) => cards.filter({ has: page.locator('.card-number, .card-continent', { hasText: new RegExp(`\\b${code}\\b`) }) })
  await expect(cards).toHaveCount(COUNTRIES.length)
  await choose(0)
  await expect(cards).toHaveCount(COUNTRIES.length - 5)
  await expect(card('FR')).toHaveCount(1)
  await expect(card('IT')).toHaveCount(0)
  await expect(page.locator('.collection-archive')).toHaveCount(0)
  await choose(1)
  await expect(cards).toHaveCount(1)
  await expect(card('IT')).toHaveCount(1)
  await expect(page.locator('.collection-archive .card-button')).toHaveCount(1)
  await choose(2)
  await expect(cards).toHaveCount(3)
  for (const code of ['NO', 'ES', 'JP']) await expect(card(code)).toHaveCount(1)
  await choose(3)
  await expect(cards).toHaveCount(1)
  await expect(card('DE')).toHaveCount(1)
  await expect(filters.getByRole('button', { name: labels[3] })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('tab', { name: german ? 'Asien' : 'Asia', exact: true }).click()
  await expect(cards).toHaveCount(0)
  await expect(page.locator('.collection-empty')).toBeVisible()
  await choose(2)
  await expect(cards).toHaveCount(1)
  await expect(card('JP')).toHaveCount(1)
  await expect(page.locator('.collection-empty')).toHaveCount(0)
  await filters.getByRole('button', { name: german ? 'Alle' : 'All', exact: true }).click()
  await expect(cards).toHaveCount(COUNTRIES.filter(country => country.continent === 'asia').length)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('unreadable Expert data does not turn a legacy third stamp into Expert', async ({ page }, info) => {
  const now = Date.UTC(2026, 10, 8, 12)
  const state = createInitialState(DEFAULT_CONFIG, now)
  state.progress.fr = { stamps: 3, encounters: 3, unlockedAt: now }
  state.capitals = { version: 99, extra: 'preserve' }
  await page.addInitScript(({ state, german }) => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', german ? 'de' : 'en')
    localStorage.setItem('terradeck:save:v1', JSON.stringify(state))
  }, { state, german: info.project.name === 'iphone-16' })
  await page.clock.setFixedTime(now)
  await page.goto('/#collection')
  const filters = page.getByRole('group', { name: info.project.name === 'iphone-16' ? 'Nach Sammelstufe filtern' : 'Filter by collection level' })
  const france = page.locator('.collection > .card-grid .card-button').filter({ has: page.locator('.card-continent', { hasText: '- FR' }) })
  await filters.getByRole('button', { name: info.project.name === 'iphone-16' ? 'Experte' : 'Expert' }).click()
  await expect(france).toHaveCount(0)
  await filters.getByRole('button', { name: info.project.name === 'iphone-16' ? 'Entdecker' : 'Explorer' }).click()
  await expect(france).toHaveCount(1)
  await expect(france.locator('.stamp-stage').last()).toHaveAttribute('aria-label', /unavailable|nicht verfügbar/)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!).capitals)).toEqual({ version: 99, extra: 'preserve' })
})
