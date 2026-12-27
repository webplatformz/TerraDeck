import { expect, test, type Page } from '@playwright/test'
import { capitalMapFeature, capitalMapProjection } from '../../src/map/capitalProjection'
import { CAPITALS } from '../../src/data/capitals'
import { COUNTRY_BY_ID } from '../../src/data/countries'
import { loadWorld } from '../../src/data/world'
import { CAPITAL_WATER } from '../../src/data/capitalWater'
import { geoDistance, geoPath } from 'd3-geo'
import { includeCapital } from './capital-coverage'

async function placePin(page: Page, id: string, coordinates: readonly [number, number]) {
  const world = await loadWorld()
  const country = COUNTRY_BY_ID[id]!
  const feature = capitalMapFeature(world.mainland.get(country.mapName)!)
  const projection = capitalMapProjection(feature)
  const point = projection([...coordinates])!
  const svg = page.locator('.capital-map-svg')
  await svg.scrollIntoViewIfNeeded()
  const box = (await svg.boundingBox())!
  const transform = await svg.evaluate(el => {
    const { k, x, y } = (el as SVGSVGElement & { __zoom: { k: number; x: number; y: number } }).__zoom
    return { k, x, y }
  })
  await svg.click({ position: {
    x: (point[0] * transform.k + transform.x) / 600 * box.width,
    y: (point[1] * transform.k + transform.y) / 480 * box.height,
  } })
  await expect(page.locator('.capital-confirm')).toBeEnabled()
}

test('capital geometry stays accurate across zoom and country changes', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Projection path comparison is viewport-independent')
  const world = await loadWorld()
  await page.goto('/debug/capital')
  for (const id of ['ch', 'pt']) {
    await page.locator('.capital-debug-selector select').selectOption(id)
    const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID[id]!.mapName)!)
    const path = geoPath(capitalMapProjection(feature))
    const expected = {
      land: path(feature) ?? '',
      water: CAPITAL_WATER.features.map(f => path(f) ?? ''),
    }
    const svg = page.locator('.capital-map-svg')
    await expect(svg).toBeVisible()
    const actual = () => svg.evaluate(el => ({
      land: el.querySelector('.capital-land')!.getAttribute('d'),
      water: Array.from(el.querySelectorAll('.capital-lake, .capital-river'), f => f.getAttribute('d')),
    }))
    const initial = await actual()
    expect(initial.land).toEqual(expected.land)
    expect(initial.water).toHaveLength(expected.water.length)
    for (let i = 0; i < expected.water.length; i++) {
      const observed = initial.water[i]!
      const reference = expected.water[i]!
      const number = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi
      expect(observed.replace(number, '#'), `${id}: water path ${i} commands`).toBe(reference.replace(number, '#'))
      const values = observed.match(number) ?? []
      const referenceValues = reference.match(number) ?? []
      expect(values).toHaveLength(referenceValues.length)
      let maxDifference = 0
      for (let j = 0; j < values.length; j++) {
        maxDifference = Math.max(maxDifference, Math.abs(Number(values[j]) - Number(referenceValues[j])))
      }
      expect(maxDifference, `${id}: water path ${i} coordinate difference`).toBeLessThan(0.00101)
    }
    await page.getByRole('button', { name: 'Zoom in' }).click()
    expect(await actual()).toEqual(initial)
  }
})

test('capital maps show neighboring countries beyond Europe', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Country context geometry is viewport-independent')
  const world = await loadWorld()
  await page.goto('/debug/capital')
  for (const [id, neighbor] of [['ug', 'Tanzania'], ['ge', 'Turkey']] as const) {
    await page.locator('.capital-debug-selector select').selectOption(id)
    const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID[id]!.mapName)!)
    const context = world.byName.get(neighbor)!
    expect(context).toBeTruthy()
    const expected = geoPath(capitalMapProjection(feature))(context)
    expect(expected).toBeTruthy()
    await expect.poll(() => page.locator('.capital-map-svg .capital-context').evaluateAll(elements =>
      elements.map(element => element.getAttribute('d')))).toContain(expected)
  }
})

test('a failed capital-map download displays an error', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Module download failure is viewport-independent')
  await page.route(/\/src\/map\/CapitalMap\.tsx(?:\?.*)?$/, route => route.abort())
  await page.goto('/debug/capital')
  await expect(page.getByRole('alert')).toContainText('map')
  await expect(page.locator('.capital-map-svg')).toHaveCount(0)
})

test('capital map is loaded on demand and shows a loading state', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Lazy loading is viewport-independent')
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  let requests = 0
  await page.route(/\/src\/map\/CapitalMap\.tsx(?:\?.*)?$/, async route => {
    requests++
    await pending
    await route.continue()
  })
  await page.addInitScript(() => localStorage.setItem('terradeck:project-notice', '1'))
  await page.goto('/#home')
  expect(requests).toBe(0)
  await page.goto('/debug/capital', { waitUntil: 'domcontentloaded' })
  try {
    await expect(page.getByRole('status')).toHaveText('Loading map…')
    expect(requests).toBe(1)
  } finally {
    release()
  }
  await expect(page.locator('.capital-map-svg')).toBeVisible()
})

test('capital pin keeps its precise tip and size when zooming', async ({ page }) => {
  await page.goto('/debug/capital')
  const bern = CAPITALS.find(entry => entry.countryId === 'ch')!
  const svg = page.locator('.capital-map-svg')
  await expect(svg).toBeVisible()
  await svg.evaluate(el => el.addEventListener('click', event => {
    const click = event as MouseEvent
    el.setAttribute('data-click-x', String(click.clientX))
    el.setAttribute('data-click-y', String(click.clientY))
  }))
  await placePin(page, 'ch', bern.coordinates)
  const pin = page.locator('.capital-pin')
  const tip = () => pin.evaluate(el => {
    const matrix = (el as SVGGElement).getScreenCTM()!
    return { x: matrix.e, y: matrix.f }
  })
  const initialTip = await tip()
  expect(initialTip.x).toBeCloseTo(Number(await svg.getAttribute('data-click-x')), 2)
  expect(initialTip.y).toBeCloseTo(Number(await svg.getAttribute('data-click-y')), 2)
  const mapPoint = await svg.evaluate((el, screenPoint) => {
    const point = new DOMPoint(screenPoint.x, screenPoint.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!.inverse())
    return { x: point.x, y: point.y }
  }, initialTip)
  const expectedTip = () => svg.evaluate((el, point) => {
    const svg = el as SVGSVGElement & { __zoom: { k: number; x: number; y: number } }
    const matrix = svg.getScreenCTM()!
    return new DOMPoint(point.x * svg.__zoom.k + svg.__zoom.x, point.y * svg.__zoom.k + svg.__zoom.y)
      .matrixTransform(matrix).toJSON() as { x: number; y: number }
  }, mapPoint)
  const initialWidth = (await pin.boundingBox())!.width
  await expect(pin.locator('.capital-pin-head')).toHaveCSS('stroke', 'rgb(74, 59, 39)')
  await expect(pin.locator('.capital-pin-needle-rim')).toHaveAttribute('d', /^M0 0 /)

  await page.getByRole('button', { name: 'Zoom in' }).click()
  const zoom = await svg.evaluate(el => (el as SVGSVGElement & { __zoom: { k: number } }).__zoom.k)
  expect(zoom).toBeGreaterThan(1)
  expect((await pin.boundingBox())!.width).toBeCloseTo(initialWidth, 1)
  const actual = await tip()
  const expected = await expectedTip()
  expect(actual.x).toBeCloseTo(expected.x, 2)
  expect(actual.y).toBeCloseTo(expected.y, 2)
})

test('debug finder tests misses and hits without reading or changing the game save', async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'terradeck:save:v1'
    const originalGet = Storage.prototype.getItem
    const originalSet = Storage.prototype.setItem
    localStorage.setItem(key, 'untouched-save')
    Object.defineProperty(window, '__capitalDebugSaveCalls', { value: [] })
    Storage.prototype.getItem = function (name) {
      if (name === key) (window as Window & { __capitalDebugSaveCalls: string[] }).__capitalDebugSaveCalls.push('read')
      return originalGet.call(this, name)
    }
    Storage.prototype.setItem = function (name, value) {
      if (name === key) (window as Window & { __capitalDebugSaveCalls: string[] }).__capitalDebugSaveCalls.push('write')
      return originalSet.call(this, name, value)
    }
  })

  await page.goto('/debug/capital')
  await expect(page.locator('.capital-debug-selector select')).toHaveValue('ch')
  await expect(page.locator('.capital-attempts')).toHaveCount(0)
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  const attribution = page.locator('.capital-map-attribution')
  await expect(attribution).toBeVisible()
  await expect(attribution).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
  await expect(attribution).toHaveAttribute('target', '_blank')
  await expect(page.locator('.capital-search > p')).toHaveCount(0)
  await expect(page.locator('.capital-target')).toHaveCount(0)
  expect(await page.evaluate(() => (window as Window & { __capitalDebugSaveCalls: string[] }).__capitalDebugSaveCalls)).toEqual([])

  await page.locator('.capital-debug-selector select').selectOption('fr')
  const paris = CAPITALS.find(entry => entry.countryId === 'fr')!
  for (let attempt = 0; attempt < 6; attempt++) {
    await placePin(page, 'fr', [paris.coordinates[0] + 0.6, paris.coordinates[1]])
    await expect(page.locator('.capital-miss')).toHaveCount(0)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--wrong')).toBeVisible()
    const miss = page.locator('.capital-miss')
    await expect(miss).toBeVisible()
    await expect(miss.locator('.capital-target-pulse')).toHaveCSS('stroke', 'rgb(207, 90, 64)')
    await expect(miss.locator('.capital-target-pulse')).toHaveCSS('animation-name', 'capital-target-pulse')
    const positions = await page.locator('.capital-map-svg').evaluate(svg => {
      const position = (selector: string) => {
        const matrix = (svg.querySelector(selector) as SVGGElement).getScreenCTM()!
        return { x: matrix.e, y: matrix.f }
      }
      return { pin: position('.capital-pin'), miss: position('.capital-miss') }
    })
    expect(positions.miss.x).toBeCloseTo(positions.pin.x, 3)
    expect(positions.miss.y).toBeCloseTo(positions.pin.y, 3)
    await expect(page.locator('.capital-target')).toHaveCount(0)
    await expect(page.locator('.capital-search > p')).toHaveCount(0)
  }

  const missWidth = (await page.locator('.capital-miss .capital-target-center').boundingBox())!.width
  await page.getByRole('button', { name: 'Zoom in' }).click()
  expect((await page.locator('.capital-miss .capital-target-center').boundingBox())!.width).toBeCloseTo(missWidth, 1)
  const svg = page.locator('.capital-map-svg')
  await svg.evaluate(el => el.setAttribute('data-retained-map', 'yes'))
  await placePin(page, 'fr', [paris.coordinates[0] + 0.12, paris.coordinates[1]])
  await expect(page.locator('.capital-miss')).toHaveCount(0)
  const zoomBefore = await svg.evaluate(el => (el as SVGSVGElement & { __zoom: { k: number; x: number; y: number } }).__zoom.toString())
  const pinBefore = await page.locator('.capital-pin').getAttribute('transform')
  await page.locator('.capital-confirm').click()
  await expect(svg).toHaveAttribute('data-retained-map', 'yes')
  expect(await svg.evaluate(el => (el as SVGSVGElement & { __zoom: { k: number; x: number; y: number } }).__zoom.toString())).toBe(zoomBefore)
  await expect(page.locator('.capital-pin--correct')).toHaveAttribute('transform', pinBefore!)
  await expect(page.locator('.capital-miss')).toHaveCount(0)
  await expect(page.locator('.capital-target-pulse')).toBeVisible()
  expect(await page.locator('.capital-target').getAttribute('transform')).not.toBe(pinBefore)
  await expect(page.locator('.capital-reward')).toBeVisible()
  await expect(page.locator('.capital-reward img')).toBeVisible()
  const photoWidths = await page.locator('.capital-photo-button').evaluate(el => ({
    photo: el.getBoundingClientRect().width,
    content: el.closest('.capital-postcard')!.querySelector('.capital-postcard-heading')!.getBoundingClientRect().width,
  }))
  expect(photoWidths.photo).toBeCloseTo(photoWidths.content, 0)
  await expect(page.locator('.capital-photo figcaption')).toHaveText('Eiffel Tower and the Seine')
  await expect(page.locator('.capital-photo a, .capital-photo details')).toHaveCount(0)
  const mapsLink = page.locator('.capital-map-link')
  await expect(mapsLink).toHaveText('Google Maps ↗')
  await expect(mapsLink).toHaveAttribute('aria-label', /Google Maps.*external link.*new tab/)
  await expect(mapsLink).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=48.85667%2C2.35222')
  await expect(mapsLink).toHaveAttribute('target', '_blank')
  await expect(mapsLink).toHaveAttribute('rel', /noopener/)
  await expect(page.locator('.capital-city-stats')).toContainText('2025')
  await expect(page.locator('.capital-city-notes p')).toHaveCount(2)
  await expect(page.locator('.capital-reward .capital-map')).toHaveCount(0)
  expect(await page.locator('.capital-map').evaluate(el =>
    !!(el.compareDocumentPosition(document.querySelector('.capital-reward')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
  expect(await page.evaluate(() => (window as Window & { __capitalDebugSaveCalls: string[] }).__capitalDebugSaveCalls)).toEqual([])
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe('untouched-save')

  const photoButton = page.locator('.capital-photo-button')
  await photoButton.click()
  const photoDialog = page.locator('.capital-photo-dialog')
  await expect(photoDialog).toBeVisible()
  await expect(photoDialog.getByRole('img')).toHaveAttribute('src', '/capitals/paris.jpg')
  await expect(photoDialog.locator('figcaption')).toHaveText('Eiffel Tower and the Seine')
  await photoDialog.locator('summary').click()
  await expect(photoDialog.getByRole('link', { name: 'CC BY-SA 3.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/3.0/')
  await expect(photoDialog.locator('details')).toContainText('Julie Anne Workman')
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(photoDialog).toHaveCount(0)
  await expect(photoButton).toBeFocused()
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('')

  await page.locator('.capital-debug-selector select').selectOption('de')
  await expect(page.locator('.capital-target')).toHaveCount(0)
  await expect(page.locator('.capital-pin')).toHaveCount(0)
  await expect(page.locator('.capital-reward')).toHaveCount(0)
})

test('new capital maps support misses and successes without changing saved progress', async ({ page }) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => localStorage.setItem('terradeck:save:v1', 'untouched-save'))
  await page.goto('/debug/capital')
  for (const id of ['pt', 'cz', 'sk', 'hu', 'pl', 'nl', 'be', 'dk', 'se', 'no', 'fi', 'ie', 'gb', 'is', 'ee', 'lv', 'lt', 'gr', 'si', 'hr', 'ba', 'rs', 'ro', 'bg', 'ua',
    'ma', 'dz', 'tn', 'ug', 'mr', 'rw', 'zm', 'zw', 'ml', 'bf', 'ne', 'td', 'ng', 'gh', 'tg', 'et', 'ke', 'am', 'ge', 'bw'].filter(includeCapital)) {
    const capital = CAPITALS.find(entry => entry.countryId === id)!
    await page.locator('.capital-debug-selector select').selectOption(id)
    await placePin(page, id, [capital.coordinates[0] + 0.6, capital.coordinates[1]])
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--wrong')).toBeVisible()
    await expect(page.locator('.capital-direction')).toBeVisible()
    await placePin(page, id, capital.coordinates)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--correct')).toBeVisible()
    await expect(page.locator('.capital-reward img')).toHaveAttribute('src', capital.photo)
    await expect(page.locator('.capital-map-attribution')).toBeVisible()
  }
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe('untouched-save')
})

test('latest European and Asian capital maps support misses and successes', async ({ page }) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => localStorage.setItem('terradeck:save:v1', 'untouched-save'))
  await page.goto('/debug/capital')
  const world = await loadWorld()
  for (const id of ['lu', 'mk', 'al', 'me', 'md', 'by', 'af', 'pk', 'in', 'np', 'bt', 'bd', 'cn', 'mn', 'kr', 'vn', 'la', 'kh', 'th', 'mm',
    'ir', 'iq', 'jo', 'tr', 'sa', 'om', 'qa', 'ae', 'az', 'uz'].filter(includeCapital)) {
    const capital = CAPITALS.find(entry => entry.countryId === id)!
    const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID[id]!.mapName)!)
    const projection = capitalMapProjection(feature)
    const corners: [number, number][] = [[50, 80], [550, 80], [50, 400], [550, 400]]
    const miss = corners
      .map(point => projection.invert!(point))
      .find(point => point && geoDistance(point, [...capital.coordinates]) * 6371 > 30)
    expect(miss, `${id}: no miss within the map frame`).toBeTruthy()
    await page.locator('.capital-debug-selector select').selectOption(id)
    await placePin(page, id, miss!)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--wrong')).toBeVisible()
    await placePin(page, id, capital.coordinates)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--correct')).toBeVisible()
    await expect(page.locator('.capital-reward img')).toHaveAttribute('src', capital.photo)
  }
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe('untouched-save')
})

test('area-ranked capital maps support misses and successes', async ({ page }) => {
  test.setTimeout(240_000)
  page.setDefaultTimeout(15_000)
  await page.addInitScript(() => localStorage.setItem('terradeck:save:v1', 'untouched-save'))
  await page.goto('/debug/capital')
  const world = await loadWorld()
  for (const id of ['ru', 'ca', 'us', 'br', 'au', 'ar', 'kz', 'cd', 'mx', 'sd', 'ly', 'pe', 'co', 'tz', 've',
    'na', 'mz', 'cl', 'cf', 'ss', 'mg', 'tm', 'cm', 'pg', 'py', 'jp', 'ph', 'cg', 'ec', 'nz'].filter(includeCapital)) {
    const capital = CAPITALS.find(entry => entry.countryId === id)!
    const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID[id]!.mapName)!)
    const projection = capitalMapProjection(feature)
    const corners: [number, number][] = [[50, 80], [550, 80], [50, 400], [550, 400]]
    const miss = corners.map(point => projection.invert!(point))
      .find(point => point && geoDistance(point, [...capital.coordinates]) * 6371 > 30)
    expect(miss, `${id}: no miss within the map frame`).toBeTruthy()
    await page.locator('.capital-debug-selector select').selectOption(id)
    await placePin(page, id, miss!)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--wrong')).toBeVisible()
    await placePin(page, id, capital.coordinates)
    await page.locator('.capital-confirm').click()
    await expect(page.locator('.capital-pin--correct')).toBeVisible()
    await expect(page.locator('.capital-reward img')).toHaveAttribute('src', capital.photo)
  }
  expect(await page.evaluate(() => localStorage.getItem('terradeck:save:v1'))).toBe('untouched-save')
})

test('capital marker respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/debug/capital')
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  const bern = CAPITALS.find(entry => entry.countryId === 'ch')!
  await placePin(page, 'ch', [bern.coordinates[0] + 0.6, bern.coordinates[1]])
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-miss .capital-target-pulse')).toHaveCSS('animation-name', 'none')
  await placePin(page, 'ch', bern.coordinates)
  await page.locator('.capital-confirm').click()
  await expect(page.locator('.capital-target-pulse')).toHaveCSS('animation-name', 'none')
})

test('miss direction is an accessible, evenly inset pulsing arrow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/debug/capital')
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  const bern = CAPITALS.find(entry => entry.countryId === 'ch')!
  await placePin(page, 'ch', [bern.coordinates[0] + 0.6, bern.coordinates[1]])
  await page.locator('.capital-confirm').click()
  const direction = page.locator('.capital-direction')
  await expect(direction).toBeVisible()
  await expect(direction).toHaveAttribute('role', 'status')
  await expect(direction).toHaveAttribute('aria-label', /^Not quite\. Try /)
  const icon = direction.locator('svg.direction-arrow')
  await expect(icon).toHaveAttribute('aria-hidden', 'true')
  await expect(icon.locator('path')).toHaveAttribute('transform', 'rotate(270 16 16)')
  await expect(icon.locator('path')).toHaveAttribute('fill', 'currentColor')
  const offsets = await direction.evaluate(el => {
    const indicator = el.getBoundingClientRect()
    const map = el.parentElement!.getBoundingClientRect()
    const borderTop = parseFloat(getComputedStyle(el.parentElement!).borderTopWidth)
    const borderRight = parseFloat(getComputedStyle(el.parentElement!).borderRightWidth)
    return {
      top: indicator.top - map.top - borderTop,
      right: map.right - borderRight - indicator.right,
    }
  })
  expect(offsets.top).toBeCloseTo(8, 1)
  expect(offsets.right).toBeCloseTo(8, 1)
  const arrow = direction.locator('.capital-direction-pulse')
  await expect(icon).toHaveCSS('color', 'rgb(207, 90, 64)')
  await expect(icon).toHaveCSS('width', '26px')
  const scales = await arrow.evaluate(el => {
    const animation = el.getAnimations()[0]
    if (!animation) throw new Error('Direction pulse animation is missing')
    animation.pause()
    return [0, 900].map(time => {
      animation.currentTime = time
      return new DOMMatrix(getComputedStyle(el).transform).a
    })
  })
  expect(scales[0]).toBeCloseTo(1)
  expect(scales[1]).toBeGreaterThan(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(arrow).toHaveCSS('animation-name', 'none')
})

test('capital pulse remains centered on the city throughout animation and zoom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/debug/capital')
  await expect(page.locator('.capital-map-svg')).toBeVisible()
  const bern = CAPITALS.find(entry => entry.countryId === 'ch')!
  await placePin(page, 'ch', bern.coordinates)
  await page.locator('.capital-confirm').click()
  const pulse = page.locator('.capital-target-pulse')
  await expect(pulse).toBeVisible()

  for (let zoom = 0; zoom < 3; zoom++) {
    if (zoom) await page.getByRole('button', { name: 'Zoom in' }).click()
    const samples = await pulse.evaluate(el => {
      const animation = el.getAnimations()[0]
      if (!animation) throw new Error('Capital pulse animation is missing')
      animation.pause()
      return [100, 700, 1400].map(time => {
        animation.currentTime = time
        const ring = el.getBoundingClientRect()
        const dot = el.parentElement!.querySelector('.capital-target-center')!.getBoundingClientRect()
        return {
          dx: (ring.left + ring.right - dot.left - dot.right) / 2,
          dy: (ring.top + ring.bottom - dot.top - dot.bottom) / 2,
          width: ring.width,
        }
      })
    })
    for (const sample of samples) {
      expect(Math.abs(sample.dx)).toBeLessThan(0.1)
      expect(Math.abs(sample.dy)).toBeLessThan(0.1)
    }
    expect(samples[2]!.width).toBeGreaterThan(samples[0]!.width)
  }
})
