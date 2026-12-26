import { expect, test, type Page } from '@playwright/test'
import { emptyAchievements } from '../../src/domain/achievements'
import { createInitialState } from '../../src/domain/challenge'
import { DEFAULT_CONFIG } from '../../src/domain/config'

async function expectUsableMap(page: Page, step: 'continent' | 'country') {
  const viewport = page.viewportSize()!
  const challengeWidth = Math.min(viewport.width, 1400)
  const svg = page.locator('.challenge-map .map-svg')
  await expect(svg).toBeVisible()
  await expect.poll(async () => svg.evaluate(el => {
    const frame = el.parentElement!
    const challenge = frame.closest('.challenge')!
    const frameWidth = innerWidth >= 900 ? challenge.clientWidth - 380 - 20 : challenge.clientWidth - 24
    const bounds = el.getBoundingClientRect()
    return {
      fillsWidth: Math.abs(frame.getBoundingClientRect().width - frameWidth) <= 1,
      svgFillsWidth: Math.abs(bounds.width - (frameWidth - 2)) <= 1,
      fillsHeight: Math.abs(bounds.height - frame.clientHeight) <= 1,
      usableHeight: bounds.height >= 100,
    }
  })).toEqual({
    fillsWidth: true,
    svgFillsWidth: true,
    fillsHeight: true,
    usableHeight: true,
  })
  await expect.poll(() => page.locator('.challenge').evaluate(el => el.getBoundingClientRect().width))
    .toBe(challengeWidth)
  const shapes = svg.locator(step === 'continent' ? '.map-continent' : 'path[data-name="France"]')
  await expect(shapes.first()).toBeVisible()
  await expect.poll(() => shapes.first().evaluate(el => {
    const bounds = (el as SVGGraphicsElement).getBBox()
    return bounds.width > 20 && bounds.height > 20
  })).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

async function openChallenge(page: Page) {
  await page.goto('/?debug')
  await page.locator('.debug-pack-form input').fill('fr')
  await page.locator('.debug-pack-form button').click()
  await expect(page.locator('.debug-pack-controls [role="status"]')).toContainText('Fran')
  await page.locator('.home-pack > .btn--primary').click()
  await page.locator('.expedition .btn--primary').click()
  await page.locator('.orders .btn--primary').click()
}

async function resumeChallenge(page: Page) {
  await page.reload()
  await page.locator('.home-pack > .btn--primary').click()
}

test.beforeEach(async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await page.addInitScript(language => {
    localStorage.setItem('terradeck:project-notice', '1')
    localStorage.setItem('terradeck:lang', language)
  }, language)
})

test('pack, continent, country and result work without resizing, including reload and resume', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await openChallenge(page)
  await expect.poll(() => page.locator('.challenge-title .prompt-flag').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.screen-bar .atlas-back')).toBeInViewport()
  await expectUsableMap(page, 'continent')
  await resumeChallenge(page)
  await page.locator('.orders .btn--primary').click()
  await expectUsableMap(page, 'continent')
  await page.getByRole('button', { name: language === 'en' ? 'Europe' : 'Europa', exact: true }).click()
  await page.locator('.sheet .btn--primary').click()
  await expect(page.locator('.challenge-map path[data-name="France"]')).toBeAttached()
  await expectUsableMap(page, 'country')

  await resumeChallenge(page)
  await expectUsableMap(page, 'country')
  const zoomIn = page.getByRole('button', { name: language === 'en' ? 'Zoom in' : 'Hineinzoomen', exact: true })
  const zoomScale = () => page.locator('.challenge-map .map-svg > g').first().evaluate(el =>
    (el as SVGGElement).transform.baseVal.consolidate()?.matrix.a ?? 1)
  for (const scale of [2, 4, 8]) {
    await zoomIn.click()
    await expect.poll(zoomScale).toBeCloseTo(scale)
  }
  await zoomIn.click()
  await expect.poll(zoomScale).toBeCloseTo(8)
  await page.getByRole('button', { name: language === 'en' ? 'Show whole continent' : 'Ganzen Kontinent anzeigen', exact: true }).click()
  await expect.poll(zoomScale).toBeCloseTo(1)
  const france = page.locator('.challenge-map path[data-name="France"]')
  if (testInfo.project.use.hasTouch) await france.tap()
  else await france.click()
  await expect(page.locator('.sheet .btn--primary')).toBeEnabled()
  await page.locator('.sheet .btn--primary').click()
  await expect(page.locator('.result-title--good')).toBeVisible()
  await expect(page.locator('.answer-comparison')).toHaveCount(0)
  await expect(page.locator('.answer-place--single')).toContainText(language === 'en' ? 'France' : 'Frankreich')
  await expect.poll(() => page.locator('.answer-place--single img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expectUsableMap(page, 'country')
})

test('wrong-continent answer reveals the country panel and flag', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await openChallenge(page)
  await page.getByRole('button', { name: language === 'en' ? 'Asia' : 'Asien', exact: true }).click()
  await page.locator('.sheet .btn--primary').click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await expect(page.locator('.answer-place')).toHaveCount(0)
  await page.getByRole('button', { name: language === 'en' ? 'Show the answer' : 'Lösung zeigen', exact: true }).click()
  await expect(page.locator('.answer-place--single')).toContainText(language === 'en' ? 'France' : 'Frankreich')
  await expect.poll(() => page.locator('.answer-place--single img').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.map-land.is-target[data-name="France"]')).toBeAttached()
  await expectUsableMap(page, 'country')
  await resumeChallenge(page)
  await expect(page.locator('.answer-place--single')).toBeVisible()
})

test('continent map shares zoom controls, caps at four and keeps gestures separate from answers', async ({ page }, testInfo) => {
  const de = testInfo.project.name === 'iphone-16'
  await openChallenge(page)
  const svg = page.locator('.challenge-map .map-svg')
  const scale = () => svg.evaluate(el => (el as SVGSVGElement & { __zoom: { k: number } }).__zoom.k)
  const zoomIn = page.getByRole('button', { name: de ? 'Hineinzoomen' : 'Zoom in', exact: true })
  const reset = page.getByRole('button', { name: de ? 'Ganze Welt anzeigen' : 'Show whole world', exact: true })
  await expect(reset).toHaveAttribute('title', de ? 'Ganze Welt anzeigen' : 'Show whole world')
  await expect(reset).toHaveCSS('width', '44px')
  await expect(reset).toHaveCSS('height', '44px')
  await expect(reset).toHaveCSS('border-radius', '50%')
  for (const expected of [2, 4, 4]) {
    await zoomIn.click()
    await expect.poll(scale).toBeCloseTo(expected)
  }
  await page.getByRole('button', { name: de ? 'Herauszoomen' : 'Zoom out', exact: true }).click()
  await expect.poll(scale).toBeCloseTo(2)
  const box = (await svg.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  if (testInfo.project.use.hasTouch) {
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x - 20, y, id: 0 }, { x: x + 20, y, id: 1 }] })
    for (const gap of [25, 35, 45, 60]) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - gap, y, id: 0 }, { x: x + gap, y, id: 1 }] })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(scale).toBeCloseTo(4)
    await session.detach()
  } else {
    const before = await svg.locator(':scope > g').getAttribute('transform')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 45, y + 25, { steps: 8 })
    await page.mouse.up()
    await expect(svg.locator(':scope > g')).not.toHaveAttribute('transform', before!)
  }
  await expect(page.locator('.map-continent.is-picked')).toHaveCount(0)
  await expect(page.locator('.sheet .btn--primary')).toBeDisabled()
  await reset.click()
  await expect.poll(scale).toBeCloseTo(1)
  await expectUsableMap(page, 'continent')
  const europe = page.getByRole('button', { name: de ? 'Europa' : 'Europe', exact: true })
  await europe.click()
  await expect.poll(scale).toBeCloseTo(1.5)
  await zoomIn.click()
  await expect.poll(scale).toBeCloseTo(3)
  await page.getByRole('button', { name: de ? 'Afrika' : 'Africa', exact: true }).click()
  await expect(page.locator('.map-continent.is-picked')).toHaveAttribute('data-continent', 'africa')
  await expect.poll(scale).toBeCloseTo(3)
  await reset.click()
  await expect.poll(scale).toBeCloseTo(1)
  await expect(page.locator('.map-continent.is-picked')).toHaveAttribute('data-continent', 'africa')
  await page.locator('.map-continent[data-continent="europe"]').dispatchEvent('click')
  await expect.poll(scale).toBeCloseTo(1.5)
  await expect(europe).toHaveClass(/is-picked/)
  await page.locator('.sheet .btn--primary').click()
  await expect(page.locator('.challenge-map path[data-name="France"]')).toBeAttached()
})

test('continent choices remain editable until explicit confirmation across map and buttons', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await openChallenge(page)
  await expect(page.locator('.map-continent[data-continent="asia"]')).toBeVisible()
  await page.clock.install()
  await page.clock.pauseAt(new Date())
  const savedChallenge = () => page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!).activeChallenge)
  const europe = page.getByRole('button', { name: language === 'en' ? 'Europe' : 'Europa', exact: true })
  const asia = page.getByRole('button', { name: language === 'en' ? 'Asia' : 'Asien', exact: true })
  const confirm = page.locator('.sheet .btn--primary')
  await expect(confirm).toBeDisabled()

  await asia.click()
  await expect(asia).toHaveClass(/is-picked/)
  await expect(page.locator('.map-continent.is-picked')).toHaveAttribute('data-continent', 'asia')
  await page.clock.runFor(5000)
  expect((await savedChallenge()).continentAnswer).toBeNull()
  await page.locator('.map-continent[data-continent="europe"]').dispatchEvent('click')
  await expect(europe).toHaveClass(/is-picked/)
  await page.clock.runFor(5000)
  expect((await savedChallenge()).continentAnswer).toBeNull()
  await page.locator('.map-continent[data-continent="asia"]').dispatchEvent('click')
  await page.clock.runFor(5000)
  expect((await savedChallenge()).continentAnswer).toBeNull()
  await europe.click()
  await page.clock.runFor(5000)
  expect((await savedChallenge()).continentAnswer).toBeNull()
  await confirm.click()
  await expect.poll(async () => (await savedChallenge()).continentAnswer).toBe('europe')
  await expect(europe).toBeDisabled()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await page.clock.runFor(700)
  await expect(page.locator('.challenge-map path[data-name="France"]')).toBeAttached()
})

test('wrong-country feedback preserves flags and map markers after reload', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await openChallenge(page)
  await page.getByRole('button', { name: language === 'en' ? 'Europe' : 'Europa', exact: true }).click()
  await page.locator('.sheet .btn--primary').click()
  const germany = page.locator('.challenge-map path[data-name="Germany"]')
  await expect(germany).toBeVisible()
  if (testInfo.project.use.hasTouch) await germany.tap()
  else await germany.click()
  await expect.poll(() => page.locator('.challenge-map .map-svg > g').first().evaluate(el =>
    (el as SVGGElement).transform.baseVal.consolidate()?.matrix.a ?? 1)).toBeCloseTo(1.5)
  await expect(page.locator('.answer-comparison')).toHaveCount(0)
  await page.locator('.sheet .btn--primary').click()
  await expect(page.locator('.answer-place--wrong')).toContainText(language === 'en' ? 'Germany' : 'Deutschland')
  await expect(page.locator('.answer-place--correct')).toContainText(language === 'en' ? 'France' : 'Frankreich')
  await expect(page.locator('.map-land.is-wrong[data-name="Germany"]')).toBeAttached()
  await expect(page.locator('.map-land.is-target[data-name="France"]')).toBeAttached()
  await expectUsableMap(page, 'country')
  await resumeChallenge(page)
  await expect(page.locator('.answer-comparison')).toBeVisible()
  for (const flag of await page.locator('.answer-comparison img').all()) {
    await expect.poll(() => flag.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true)
  }
})

test('continent and full collection resets preserve achievements across reloads', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await page.goto('/?debug#collection')
  await expect(page.locator('.collection')).toBeVisible()
  const achievements = {
    ...emptyAchievements(),
    encounters: 3, perfect: 3, visitors: 2, discovered: ['fr', 'jp'], collected: ['jp'],
    earned: { 'first-card': { at: 100, target: 1, acknowledged: true } },
  }
  const saved = {
    ...createInitialState(DEFAULT_CONFIG),
    progress: {
      fr: { stamps: 1, encounters: 1, unlockedAt: null },
      jp: { stamps: 2, encounters: 2, unlockedAt: 100 },
      li: { stamps: 1, encounters: 1, unlockedAt: null },
    },
    achievements,
  }
  await page.evaluate(saved => {
    const key = 'terradeck:save:v1'
    localStorage.setItem(key, JSON.stringify(saved))
  }, saved)
  await page.reload()
  await page.locator('.collection-reset summary').click()
  const resetActions = page.locator('.collection-reset-actions')
  const labels = language === 'en'
    ? ['Reset all countries', 'Reset Africa', 'Reset Asia', 'Reset Europe', 'Reset North America', 'Reset South America', 'Reset Oceania']
    : ['Alle Länder zurücksetzen', 'Afrika zurücksetzen', 'Asien zurücksetzen', 'Europa zurücksetzen', 'Nordamerika zurücksetzen', 'Südamerika zurücksetzen', 'Ozeanien zurücksetzen']
  await expect(resetActions.locator('button')).toHaveText(labels)
  for (const label of labels) {
    page.once('dialog', dialog => {
      expect(dialog.message()).toContain(`${label}?`)
      return dialog.dismiss()
    })
    await resetActions.getByRole('button', { name: label, exact: true }).click()
  }
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!))).progress).toEqual(saved.progress)
  await expect(page.locator('.collection-archive')).toBeVisible()
  await page.getByRole('tab', { name: language === 'en' ? 'Asia' : 'Asien', exact: true }).click()
  await expect(resetActions.locator('button')).toHaveText(labels)
  page.once('dialog', dialog => dialog.accept())
  await resetActions.getByRole('button', { name: language === 'en' ? 'Reset Europe' : 'Europa zurücksetzen', exact: true }).click()
  await expect(page.locator('.collection-reset-status')).toBeVisible()
  await expect(page.locator('.collection-archive')).toHaveCount(0)
  const partial = await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!))
  expect(partial.progress.fr).toBeUndefined()
  expect(partial.progress.li).toBeUndefined()
  expect(partial.progress.jp.stamps).toBe(2)
  expect(partial.achievements).toMatchObject(achievements)
  page.once('dialog', dialog => dialog.accept())
  await page.locator('.collection-reset-actions button').first().click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!).progress)).toEqual({})
  await page.reload()
  await expect(page.locator('.collection .page-header h1')).toContainText('0 / 168')
  const preserved = await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!).achievements)
  expect(preserved).toMatchObject(achievements)
  expect(preserved.completionCollected).toContain('jp')
})

test('cross-tab reset cancels an unfinished challenge and refunds one pack', async ({ page }, testInfo) => {
  const language = testInfo.project.name === 'iphone-16' ? 'de' : 'en'
  await openChallenge(page)
  await expectUsableMap(page, 'continent')
  const beforeReset = await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!))
  const otherTab = await page.context().newPage()
  await otherTab.goto('/?debug#collection')
  await otherTab.locator('.collection-reset summary').click()
  otherTab.once('dialog', dialog => dialog.accept())
  await otherTab.locator('.collection-reset-actions').getByRole('button', { name: language === 'en' ? 'Reset Europe' : 'Europa zurücksetzen', exact: true }).click()
  await expect(otherTab.locator('.collection-reset-status')).toBeVisible()
  await expect(page.locator('.home-pack')).toBeVisible()
  const afterReset = await page.evaluate(() => JSON.parse(localStorage.getItem('terradeck:save:v1')!))
  expect(afterReset.activeChallenge).toBeNull()
  expect(afterReset.packs).toBe(Math.min(DEFAULT_CONFIG.maxPacks, beforeReset.packs + 1))
  expect(afterReset.achievements).toEqual(beforeReset.achievements)
  await otherTab.close()
})
