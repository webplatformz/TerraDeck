import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { geoDistance } from 'd3-geo'
import { CAPITALS } from '../src/data/capitals.ts'
import { CAPITAL_WATER } from '../src/data/capitalWater.ts'
import { createInitialState } from '../src/domain/challenge.ts'
import { DEFAULT_CONFIG } from '../src/domain/config.ts'
import {
  CAPITAL_RADIUS_KM, EARTH_RADIUS_KM, capitalEligible, capitalFound, capitalExpertStatus, capitalRemaining,
  capitalHit, capitalDirection, capitalResetAt, isCapitalDiscovery, migrateCapitalDiscovery, placeCapitalPin, submitCapitalPin,
} from '../src/domain/capitalDiscovery.ts'
import { LocalStorageRepository, STORAGE_KEY } from '../src/persistence/LocalStorageRepository.ts'
import { parseGameState } from '../src/persistence/validate.ts'
import { resetCollection } from '../src/domain/resetCollection.ts'
import { COUNTRIES } from '../src/data/countries.ts'

const now = Date.UTC(2026, 10, 8, 12)
const fresh = () => ({ ...createInitialState(DEFAULT_CONFIG, now),
  progress: Object.fromEntries(CAPITALS.map(c => [c.countryId, { stamps: 2, encounters: 2, unlockedAt: now }])) })
const place = (state, id = 'fr', pin = [0, 0], at = now) => placeCapitalPin(state, id, pin, at, 2)
const confirm = (state, id = 'fr', at = now) => submitCapitalPin(state, id, state.capitals.revision, at, 2)
const clone = v => JSON.parse(JSON.stringify(v))
function storage() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, v) => values.set(key, v), removeItem: key => values.delete(key) }
}
function locks(t) {
  let queue = Promise.resolve()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value: { locks: { request: (_name, fn) => {
    const result = queue.then(fn)
    queue = result.catch(() => {})
    return result
  } } }, configurable: true })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor)
    else delete globalThis.navigator
  })
}

test('eligibility matches collection, never merely revealed or non-pilot cards', () => {
  const state = fresh()
  assert.equal(capitalEligible(state, 'fr', 2), true)
  state.progress.fr.stamps = 1
  state.progress.fr.discoveredAt = now
  assert.equal(capitalEligible(state, 'fr', 2), false)
  state.progress.id = { stamps: 2, encounters: 2, unlockedAt: now }
  assert.equal(capitalEligible(state, 'id', 2), false)
  assert.throws(() => place(state), /not available/)
})

test('Expert derives from supported, valid capital discovery and current Explorer eligibility', () => {
  const state = fresh()
  state.progress.fr.stamps = 3
  assert.equal(capitalExpertStatus(state, 'fr', 2), 'not-earned')
  assert.equal(capitalExpertStatus(state, 'id', 2), undefined)
  const originalProgress = clone(state.progress)
  state.capitals = { version: 1, day: '2026-11-08', used: 1, revision: 1, found: { fr: now }, searches: {}, extra: 'preserved' }
  assert.equal(capitalExpertStatus(state, 'fr', 2), 'earned')
  assert.equal(capitalExpertStatus(parseGameState(clone(state)), 'fr', 2), 'earned')
  assert.deepEqual(state.progress, originalProgress)
  const reset = resetCollection(state, COUNTRIES, 'all', now, DEFAULT_CONFIG)
  assert.equal(capitalExpertStatus(reset, 'fr', 2), 'not-earned')
  assert.deepEqual(reset.capitals, state.capitals)
  reset.progress.fr = originalProgress.fr
  assert.equal(capitalExpertStatus(reset, 'fr', 2), 'earned')
  state.capitals = { version: 99, found: { fr: now } }
  assert.equal(capitalExpertStatus(state, 'fr', 2), 'unavailable')
})

test('25 km boundary uses great-circle distance, including cross-border coordinates', () => {
  const target = [0, 0]
  const latitude = CAPITAL_RADIUS_KM / EARTH_RADIUS_KM * 180 / Math.PI
  assert.equal(capitalHit([0, latitude], target), true)
  assert.equal(capitalHit([0, latitude - 0.00001], target), true)
  assert.equal(capitalHit([0, latitude + 0.00001], target), false)
  assert.ok(Math.abs(geoDistance([0, latitude], target) * EARTH_RADIUS_KM - 25) < 1e-8)
  for (const c of CAPITALS) assert.equal(capitalHit([...c.coordinates], c.coordinates), true)
  for (let direction = 0; direction < 8; direction++) {
    const angle = direction * Math.PI / 4
    assert.equal(capitalDirection([0, 0], [Math.sin(angle), -Math.cos(angle)]), direction)
  }
})

test('five shared guesses, duplicates, daily rollover, persistent searches and discoveries', () => {
  let state = fresh()
  const original = clone(state.progress)
  for (let i = 0; i < 5; i++) {
    state = place(state, i % 2 ? 'de' : 'fr')
    const before = state
    state = confirm(state, i % 2 ? 'de' : 'fr')
    assert.equal(capitalRemaining(state, now), 4 - i)
    assert.strictEqual(submitCapitalPin(state, i % 2 ? 'de' : 'fr', before.capitals.revision, now, 2), state)
  }
  assert.throws(() => confirm(place(state)), /No capital attempts/)
  const paris = CAPITALS.find(c => c.countryId === 'fr')
  assert.throws(() => confirm(place(state, 'fr', [...paris.coordinates])), /No capital attempts/)
  const reloaded = parseGameState(clone(state))
  assert.deepEqual(reloaded.capitals, state.capitals)
  const tomorrow = now + 86400000
  assert.equal(capitalRemaining(reloaded, tomorrow), 5)
  const capital = CAPITALS.find(c => c.countryId === 'fr')
  state = confirm(place(reloaded, 'fr', [...capital.coordinates], tomorrow), 'fr', tomorrow)
  assert.equal(capitalFound(state, 'fr'), true)
  assert.equal(capitalRemaining(state, tomorrow), 5)
  assert.equal(capitalRemaining(state, now), 5)
  assert.equal(capitalResetAt(state, now), Date.UTC(2026, 10, 10))
  assert.deepEqual(state.progress, original)
  assert.equal(state.capitals.searches.de.lastMiss.length, 2)
  assert.equal(capitalFound(resetCollection(state, COUNTRIES, 'all', tomorrow, DEFAULT_CONFIG), 'fr'), true)
})

test('legacy saves initialize lazily; unsupported and invalid data stay untouched', () => {
  const legacy = parseGameState(clone(fresh()))
  assert.equal(legacy.capitals, undefined)
  assert.equal(capitalRemaining(legacy, now), 5)
  const state = place(legacy)
  state.capitals.extra = { future: true }
  state.capitals.searches.fr.extra = 'kept'
  const next = confirm(parseGameState(clone(state)))
  assert.deepEqual(next.capitals.extra, { future: true })
  assert.equal(next.capitals.searches.fr.extra, 'kept')
  assert.equal(isCapitalDiscovery({ ...state.capitals, day: '2026-02-31' }), false)
  for (const capitals of [{ version: 3, future: { untouched: true } }, { version: 1, used: -1 }, { ...state.capitals, version: 1, legacyV1: 'occupied' }]) {
    const blocked = parseGameState({ ...clone(fresh()), capitals })
    assert.deepEqual(blocked.capitals, capitals)
    assert.equal(isCapitalDiscovery(capitals), false)
    assert.equal(capitalRemaining(blocked, now), 0)
    assert.throws(() => place(blocked), /preserved/)
    assert.deepEqual(blocked.progress, fresh().progress)
  }
})

test('v1 migration preserves original data and conservative usage; only new misses spend', () => {
  const legacy = { version: 1, day: '2026-11-08', used: 2, revision: 3,
    found: { de: now }, searches: { fr: { pin: [0, 0], lastMiss: [0, 0], extra: 'kept' } }, extra: { kept: true } }
  const original = clone(legacy)
  const migrated = migrateCapitalDiscovery(legacy)
  assert.deepEqual(legacy, original)
  assert.deepEqual(migrated.legacyV1, original)
  assert.strictEqual(migrateCapitalDiscovery(migrated), migrated)
  let state = { ...fresh(), capitals: legacy }
  const capital = CAPITALS.find(c => c.countryId === 'fr')
  state = confirm(place(state, 'fr', [...capital.coordinates]))
  assert.equal(state.capitals.version, 2)
  assert.equal(state.capitals.used, 2)
  assert.equal(capitalRemaining(state, now), 3)
  assert.deepEqual(state.capitals.legacyV1, original)
  assert.deepEqual(parseGameState(clone(state)).capitals, clone(state.capitals))
  state = confirm(place(state, 'it'), 'it')
  assert.equal(capitalRemaining(state, now), 2)
  assert.equal(state.capitals.searches.fr.extra, 'kept')
  assert.deepEqual(state.capitals.extra, { kept: true })
})

test('failed migration preserves the v1 save and a retry migrates once', async t => {
  locks(t)
  const store = storage()
  const repo = new LocalStorageRepository(store)
  const legacy = { version: 1, day: '2026-11-08', used: 3, revision: 1, found: {}, searches: {}, extra: 'retained' }
  await repo.save({ ...fresh(), capitals: legacy })
  const raw = store.getItem(STORAGE_KEY)
  const originalSetItem = store.setItem
  t.mock.method(store, 'setItem', () => { throw new Error('quota') })
  await assert.rejects(repo.update(fresh, s => place(s), { durable: true }), /quota/)
  assert.equal(store.getItem(STORAGE_KEY), raw)
  store.setItem = originalSetItem
  const result = await repo.update(fresh, s => place(s), { durable: true })
  assert.equal(result.capitals.version, 2)
  assert.equal(result.capitals.used, 3)
  assert.deepEqual(result.capitals.legacyV1, legacy)
  const again = await repo.update(fresh, s => place(s), { durable: true })
  assert.deepEqual(again.capitals.legacyV1, legacy)
})

test('durable cross-tab transactions serialize and prevent duplicate confirmations/overspending', async t => {
  locks(t)
  const store = storage()
  const a = new LocalStorageRepository(store)
  const b = new LocalStorageRepository(store)
  await a.save(fresh())
  let state = await a.update(fresh, s => place(s), { durable: true })
  const revision = state.capitals.revision
  await Promise.all([a, b].map(repo => repo.update(fresh, s => submitCapitalPin(s, 'fr', revision, now, 2), { durable: true })))
  assert.equal((await a.load()).capitals.used, 1)
  for (let i = 0; i < 3; i++) {
    state = await a.update(fresh, s => place(s), { durable: true })
    await a.update(fresh, s => confirm(s), { durable: true })
  }
  state = await a.update(fresh, s => place(s), { durable: true })
  await Promise.all([a, b].map(repo => repo.update(fresh, s => submitCapitalPin(s, 'fr', state.capitals.revision, now, 2), { durable: true })))
  assert.equal((await b.load()).capitals.used, 5)
})

test('storage failure does not spend or unlock; missing locks refuse unsafe updates', async t => {
  locks(t)
  const store = storage()
  const repo = new LocalStorageRepository(store)
  const capital = CAPITALS.find(c => c.countryId === 'fr')
  await repo.save(place(fresh(), 'fr', [...capital.coordinates]))
  const raw = store.getItem(STORAGE_KEY)
  t.mock.method(store, 'setItem', () => { throw new Error('quota') })
  await assert.rejects(repo.update(fresh, s => confirm(s), { durable: true }), /quota/)
  assert.equal(store.getItem(STORAGE_KEY), raw)
})

test('capital writes explicitly refuse browsers without cross-tab locks', async t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor)
    else delete globalThis.navigator
  })
  const repo = new LocalStorageRepository(storage())
  await assert.rejects(repo.update(fresh, s => place(s), { durable: true }), /Web Locks/)
})

test('capital photos, bilingual content, provenance and water geometry are bundled', () => {
  const sources = JSON.parse(readFileSync(new URL('../scripts/capitals/photo-sources.json', import.meta.url), 'utf8'))
  assert.equal(sources.length, CAPITALS.length)
  assert.deepEqual(CAPITALS.map(c => c.countryId).sort(), [
    'ae', 'af', 'al', 'am', 'ar', 'at', 'au', 'az', 'ba', 'bd', 'be', 'bf', 'bg', 'br', 'bt', 'bw',
    'by', 'ca', 'cd', 'cf', 'cg', 'ch', 'cl', 'cm', 'cn', 'co', 'cz', 'de', 'dk', 'dz', 'ec', 'ee',
    'es', 'et', 'fi', 'fr', 'gb', 'ge', 'gh', 'gr', 'hr', 'hu', 'ie', 'in', 'iq', 'ir', 'is', 'it',
    'jo', 'jp', 'ke', 'kh', 'kr', 'kz', 'la', 'lt', 'lu', 'lv', 'ly', 'ma', 'md', 'me', 'mg', 'mk',
    'ml', 'mm', 'mn', 'mr', 'mx', 'mz', 'na', 'ne', 'ng', 'nl', 'no', 'np', 'nz', 'om', 'pe', 'pg',
    'ph', 'pk', 'pl', 'pt', 'py', 'qa', 'ro', 'rs', 'ru', 'rw', 'sa', 'sd', 'se', 'si', 'sk', 'ss',
    'td', 'tg', 'th', 'tm', 'tn', 'tr', 'tz', 'ua', 'ug', 'us', 'uz', 've', 'vn', 'zm', 'zw',
  ])
  for (const c of CAPITALS) {
    const path = `public/${c.photo.replace(/^\//, '')}`
    assert.ok(existsSync(path), path)
    assert.ok(readFileSync(path).length > 1000)
    const source = sources.find(item => item.countryId === c.countryId)
    assert.ok(source, c.countryId)
    assert.equal(source.localPath, path)
    assert.equal(source.source, c.source)
    assert.equal(source.creator, c.photographer)
    assert.equal(source.licence === 'CC0' ? 'CC0 1.0' : source.licence, c.licence)
    assert.equal(source.sha256, createHash('sha256').update(readFileSync(path)).digest('hex'))
    assert.ok(c.attribution && c.photographer && c.source.startsWith('https://') && c.licence && c.licenceUrl.startsWith('https://') && c.coordinateSource)
    assert.ok(Number.isInteger(c.population.value) && c.population.value > 0)
    assert.ok(Number.isInteger(c.population.year) && c.population.year >= 2000)
    for (const lang of ['en', 'de']) {
      assert.equal(c.facts[lang].length, 2)
      assert.ok(c.name[lang] && c.photoAlt[lang] && c.photoCaption[lang])
    }
  }
  assert.ok(CAPITAL_WATER.features.some(f => f.geometry.type.includes('LineString')))
  assert.ok(CAPITAL_WATER.features.some(f => f.geometry.type.includes('Polygon')))
})

test('new capitals preserve older discovery data and use the existing expert rules', () => {
  const state = fresh()
  state.capitals = {
    version: 2, day: '2026-11-08', used: 2, revision: 3,
    found: { fr: now - 1 }, searches: { de: { pin: [13, 52], extra: 'preserved' } },
    extra: { future: true },
  }
  state.activeChallenge = {
    countryId: 'fr', startedAt: now, step: 'country', continentAnswer: 'europe',
    countryAnswer: null, outcome: null, unlocked: false,
  }
  state.dailyTours = { version: 1, records: {} }
  for (const id of ['nl', 'be', 'dk', 'se', 'no', 'fi', 'ie', 'gb', 'is', 'ee', 'lv', 'lt', 'gr', 'si', 'hr', 'ba', 'rs', 'ro', 'bg', 'ua',
    'ma', 'dz', 'tn', 'ug', 'mr', 'rw', 'zm', 'zw', 'ml', 'bf', 'ne', 'td', 'ng', 'gh', 'tg', 'et', 'ke', 'am', 'ge', 'bw',
    'lu', 'mk', 'al', 'me', 'md', 'by', 'af', 'pk', 'in', 'np', 'bt', 'bd', 'cn', 'mn', 'kr', 'vn', 'la', 'kh', 'th', 'mm',
    'ir', 'iq', 'jo', 'tr', 'sa', 'om', 'qa', 'ae', 'az', 'uz',
    'ru', 'ca', 'us', 'br', 'au', 'ar', 'kz', 'cd', 'mx', 'sd', 'ly', 'pe', 'co', 'tz', 've',
    'na', 'mz', 'cl', 'cf', 'ss', 'mg', 'tm', 'cm', 'pg', 'py', 'jp', 'ph', 'cg', 'ec', 'nz']) {
    const capital = CAPITALS.find(entry => entry.countryId === id)
    assert.ok(capital)
    assert.equal(capitalEligible(state, id, 2), true)
    assert.equal(capitalExpertStatus(state, id, 2), 'not-earned')
    const placed = place(state, id, [...capital.coordinates])
    const result = confirm(placed, id)
    assert.equal(result.capitals.used, 2)
    assert.equal(capitalExpertStatus(result, id, 2), 'earned')
    assert.deepEqual(result.capitals.searches.de, state.capitals.searches.de)
    assert.deepEqual(result.capitals.extra, state.capitals.extra)
    assert.equal(result.capitals.found.fr, now - 1)
    assert.deepEqual(result.activeChallenge, state.activeChallenge)
    assert.deepEqual(result.dailyTours, state.dailyTours)
  }
})
