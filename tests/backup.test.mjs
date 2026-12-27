import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createInitialState } from '../src/domain/challenge.ts'
import { DEFAULT_CONFIG } from '../src/domain/config.ts'
import { startDailyTour, expireDailyTours } from '../src/domain/dailyTour.ts'
import { CONTINENT_TRAINING_STORAGE_KEY } from '../src/domain/continentTraining.ts'
import { createBackup, parseBackup, restoreBackup } from '../src/persistence/backup.ts'
import { BACKUP_PREVIOUS_KEY, BACKUP_RECOVERY_KEY, recoverInterruptedRestore } from '../src/persistence/backupRecovery.ts'
import { LocalStorageRepository, STORAGE_KEY } from '../src/persistence/LocalStorageRepository.ts'
import { ContinentTrainingStore } from '../src/persistence/ContinentTrainingStore.ts'
import { COUNTRIES } from '../src/data/countries.ts'
import { CAPITALS } from '../src/data/capitals.ts'
import { TOUR_CATALOGUE } from '../src/data/dailyTours.ts'
import { ACHIEVEMENT_IDS, achievementProgress } from '../src/domain/achievements.ts'
import { capitalExpertStatus, isCapitalDiscovery } from '../src/domain/capitalDiscovery.ts'
import { continentTrainingCountryIds } from '../src/domain/continentTraining.ts'

function storage() {
  const data = new Map()
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
}

test('backup preserves optional fields and separate training, and restore retains the previous pair', () => {
  const source = storage()
  const main = { ...createInitialState(DEFAULT_CONFIG), unknown: { kept: true } }
  const training = { version: 1, session: { continent: 'europe', placedIds: ['fr'], streak: 1, extra: true }, extra: 'keep' }
  source.setItem(STORAGE_KEY, JSON.stringify(main))
  source.setItem(CONTINENT_TRAINING_STORAGE_KEY, JSON.stringify(training))
  const backup = createBackup(source)
  const destination = storage()
  destination.setItem(STORAGE_KEY, '{"old":true}')
  restoreBackup(destination, backup)
  assert.deepEqual(JSON.parse(destination.getItem(STORAGE_KEY)), main)
  assert.deepEqual(JSON.parse(destination.getItem(CONTINENT_TRAINING_STORAGE_KEY)), training)
  assert.deepEqual(JSON.parse(destination.getItem(BACKUP_PREVIOUS_KEY)), { main: '{"old":true}', training: null })
  assert.equal(destination.getItem(BACKUP_RECOVERY_KEY), null)
})

test('invalid and newer backups are rejected before writes', () => {
  const store = storage()
  store.setItem(STORAGE_KEY, JSON.stringify(createInitialState(DEFAULT_CONFIG)))
  const backup = createBackup(store)
  for (const invalid of [null, { ...backup, version: 2 }, { ...backup, main: { schemaVersion: 2 } },
    { ...backup, training: { version: 2, session: {} } }]) {
    assert.throws(() => parseBackup(invalid))
    assert.throws(() => restoreBackup(store, invalid))
  }
  assert.equal(store.getItem(BACKUP_PREVIOUS_KEY), null)
})

test('failed or interrupted restores recover both original records', () => {
  const store = storage()
  const previous = JSON.stringify(createInitialState(DEFAULT_CONFIG))
  store.setItem(STORAGE_KEY, previous)
  store.setItem(CONTINENT_TRAINING_STORAGE_KEY, '{"original":true}')
  const backup = { format: 'terradeck-backup', version: 1, appVersion: 'v1', exportedAt: '2026-12-27T00:00:00Z',
    main: { ...createInitialState(DEFAULT_CONFIG), packs: 3 }, training: null }
  const setItem = store.setItem
  let fail = true
  store.setItem = (key, value) => {
    if (key === STORAGE_KEY && fail) { fail = false; throw new Error('full') }
    setItem(key, value)
  }
  assert.throws(() => restoreBackup(store, backup), /full/)
  assert.equal(store.getItem(STORAGE_KEY), previous)
  assert.equal(store.getItem(CONTINENT_TRAINING_STORAGE_KEY), '{"original":true}')
  store.setItem(BACKUP_RECOVERY_KEY, JSON.stringify({ main: previous, training: '{"original":true}' }))
  store.setItem(STORAGE_KEY, '{"partial":true}')
  store.removeItem(CONTINENT_TRAINING_STORAGE_KEY)
  assert.equal(recoverInterruptedRestore(store), true)
  assert.equal(recoverInterruptedRestore(store), false)
  assert.equal(store.getItem(STORAGE_KEY), previous)
  assert.equal(store.getItem(CONTINENT_TRAINING_STORAGE_KEY), '{"original":true}')
})

test('example backups validate and represent their documented stages', async () => {
  const fixture = async name => JSON.parse(await readFile(new URL(`./fixtures/backups/${name}.json`, import.meta.url), 'utf8'))
  const fresh = parseBackup(await fixture('new-player'))
  const established = parseBackup(await fixture('established-player'))
  const inProgress = parseBackup(await fixture('in-progress'))
  assert.equal(Object.keys(fresh.main.progress).length, 0)
  assert.equal(established.main.progress.fr.stamps, 2)
  assert.equal(established.main.capitals.found.fr > 0, true)
  assert.ok(established.main.achievements.earned['first-visitor'])
  assert.equal(inProgress.main.activeChallenge.countryId, 'fr')
  assert.deepEqual(inProgress.training.session.placedIds, ['fr', 'de'])
  for (const name of ['invalid', 'unsupported-version']) {
    const value = await fixture(name)
    assert.throws(() => parseBackup(value))
  }
})

test('completed example contains fully playable collection, capitals, achievements, tours and training', async () => {
  const raw = JSON.parse(await readFile(new URL('./fixtures/backups/completed-player.json', import.meta.url), 'utf8'))
  const backup = parseBackup(raw)
  const { main, training } = backup
  assert.equal(Object.keys(main.progress).length, COUNTRIES.length)
  for (const country of COUNTRIES) {
    assert.ok(main.progress[country.id].stamps >= DEFAULT_CONFIG.stampsToUnlock, country.id)
  }
  assert.ok(isCapitalDiscovery(main.capitals))
  const playable = new Set(COUNTRIES.map(country => country.id))
  const capitals = CAPITALS.filter(capital => playable.has(capital.countryId))
  assert.equal(Object.keys(main.capitals.found).length, capitals.length)
  for (const capital of capitals) {
    assert.equal(capitalExpertStatus(main, capital.countryId, DEFAULT_CONFIG.stampsToUnlock), 'earned', capital.countryId)
  }
  assert.equal(Object.keys(main.achievements.earned).length, ACHIEVEMENT_IDS.length)
  for (const id of ACHIEVEMENT_IDS) {
    assert.ok(main.achievements.earned[id]?.acknowledged, id)
    const progress = achievementProgress(id, main, COUNTRIES)
    assert.equal(progress.current, progress.target, id)
  }
  const tours = Object.values(main.dailyTours.records)
  assert.ok(tours.some(run => run.correctCount < 5 && run.totalKm <= 500))
  assert.ok(tours.every(run => run.status === 'completed' && run.phase === 'result' && run.rewards.applied))
  const perfectRoutes = new Set(tours.filter(run => run.correctCount === 5).map(run => run.assignment.definitionId))
  for (const route of TOUR_CATALOGUE) assert.ok(perfectRoutes.has(route.id), route.id)
  const ids = continentTrainingCountryIds('europe')
  assert.deepEqual(training.session.placedIds, ids)
  assert.equal(training.session.streak, ids.length)
  const destination = storage()
  restoreBackup(destination, backup)
  assert.deepEqual(createBackup(destination).main, main)
  assert.deepEqual(createBackup(destination).training, training)
})

test('legacy saves and active or expired tours round-trip without losing fields', () => {
  const day = Date.UTC(2026, 9, 25, 12)
  const initial = createInitialState(DEFAULT_CONFIG)
  const active = startDailyTour(initial, day)
  assert.ok(active.dailyTours)
  for (const main of [initial, active, expireDailyTours(active, day + 2 * 86400000)]) {
    const store = storage()
    const withUnknown = { ...main, extra: { future: [1, 'kept'] } }
    store.setItem(STORAGE_KEY, JSON.stringify(withUnknown))
    const backup = createBackup(store)
    restoreBackup(store, backup)
    assert.deepEqual(JSON.parse(store.getItem(STORAGE_KEY)), withUnknown)
  }
})

test('each failed restore operation preserves or recovers both original values', () => {
  for (const training of [null, { version: 1, session: { continent: 'europe', placedIds: ['fr'], streak: 1 } }]) {
    for (let failure = 1; failure <= 5; failure++) {
      const store = storage()
      const original = JSON.stringify(createInitialState(DEFAULT_CONFIG))
      store.setItem(STORAGE_KEY, original)
      store.setItem(CONTINENT_TRAINING_STORAGE_KEY, 'old training')
      const backup = { format: 'terradeck-backup', version: 1, appVersion: 'v1', exportedAt: '2026-12-27T00:00:00Z',
        main: { ...createInitialState(DEFAULT_CONFIG), packs: 3 }, training }
      const set = store.setItem
      const remove = store.removeItem
      let calls = 0
      store.setItem = (key, value) => { if (++calls === failure) throw new Error('injected failure'); set(key, value) }
      store.removeItem = key => { if (++calls === failure) throw new Error('injected failure'); remove(key) }
      assert.throws(() => restoreBackup(store, backup), /injected failure/)
      recoverInterruptedRestore(store)
      assert.equal(store.getItem(STORAGE_KEY), original)
      assert.equal(store.getItem(CONTINENT_TRAINING_STORAGE_KEY), 'old training')
      assert.equal(store.getItem(BACKUP_RECOVERY_KEY), null)
    }
  }
})

test('failed recovery retains its journal and succeeds on a later initialization', async () => {
  const store = storage()
  const original = JSON.stringify(createInitialState(DEFAULT_CONFIG))
  store.setItem(BACKUP_RECOVERY_KEY, JSON.stringify({ main: original, training: null }))
  store.setItem(STORAGE_KEY, '{"partial":true}')
  const set = store.setItem
  store.setItem = () => { throw new Error('storage full') }
  await assert.rejects(new LocalStorageRepository(store).update(() => createInitialState(DEFAULT_CONFIG), s => s), /storage full/)
  assert.notEqual(store.getItem(BACKUP_RECOVERY_KEY), null)
  store.setItem = set
  await new LocalStorageRepository(store).update(() => createInitialState(DEFAULT_CONFIG), s => s)
  assert.equal(store.getItem(BACKUP_RECOVERY_KEY), null)
  assert.equal(store.getItem(STORAGE_KEY), original)
  assert.equal(store.getItem(CONTINENT_TRAINING_STORAGE_KEY), null)
  store.setItem(BACKUP_RECOVERY_KEY, '{bad json')
  await assert.rejects(new LocalStorageRepository(store).update(() => createInitialState(DEFAULT_CONFIG), s => s))
  assert.equal(store.getItem(STORAGE_KEY), original)
  assert.equal(store.getItem(BACKUP_RECOVERY_KEY), '{bad json')
})

test('unreadable recovery storage never writes a possibly partial save', async () => {
  const store = storage()
  store.setItem(STORAGE_KEY, '{"partial":true}')
  const get = store.getItem
  store.getItem = key => {
    if (key === BACKUP_RECOVERY_KEY) throw new Error('storage unavailable')
    return get(key)
  }
  const repository = new LocalStorageRepository(store)
  await repository.update(() => createInitialState(DEFAULT_CONFIG), state => ({ ...state, packs: 4 }))
  assert.equal(repository.hasUnavailableStorage(), true)
  assert.equal(store.getItem(STORAGE_KEY), '{"partial":true}')
  await assert.rejects(repository.update(() => createInitialState(DEFAULT_CONFIG), s => s, { durable: true }))
})

test('training cannot be changed while backup recovery is pending', () => {
  const store = storage()
  const training = new ContinentTrainingStore(store)
  training.write({ continent: 'europe', placedIds: ['fr'], streak: 1 })
  const original = store.getItem(CONTINENT_TRAINING_STORAGE_KEY)
  store.setItem(BACKUP_RECOVERY_KEY, JSON.stringify({ main: null, training: original }))
  assert.throws(() => training.write({ continent: 'europe', placedIds: [], streak: 0 }), /recovery/)
  assert.throws(() => training.clear(), /recovery/)
  assert.equal(store.getItem(CONTINENT_TRAINING_STORAGE_KEY), original)
})
