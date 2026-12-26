import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const normalize = text => text.replace(/\r\n/g, '\n')
const capitalLicences = ['CC-BY-SA-3.0.txt', 'CC-BY-SA-4.0.txt', 'CC0-1.0.txt',
  'CC-BY-2.0.txt', 'CC-BY-3.0.txt', 'CC-BY-4.0.txt', 'CC-BY-SA-2.0.txt', 'CC-BY-SA-3.0-DE.txt']
const capitalPhotos = JSON.parse(read('scripts/capitals/photo-sources.json'))

test('bundled notices retain complete production dependency, country-data and capital licences', () => {
  const notices = read('public/third-party-notices.txt')
  assert.equal(notices, normalize(notices), 'Licence bundle must use portable LF line endings')
  const lock = JSON.parse(read('package-lock.json'))
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (!path || entry.dev) continue
    const manifest = JSON.parse(read(`${path}/package.json`))
    assert.ok(notices.includes(`${manifest.name} ${manifest.version} — ${manifest.license}`), path)
    const files = readdirSync(new URL(`${path}/`, root))
      .filter(name => /^(licen[sc]e|copying|notice|ofl|copyright|thirdpartynotice)/i.test(name))
    assert.ok(files.length, path)
    for (const file of files) assert.ok(notices.includes(normalize(read(`${path}/${file}`))), `${path}/${file}`)
  }
  assert.ok(notices.includes(normalize(read('scripts/licenses/rest-countries-MPL-2.0.txt'))))
  for (const licence of capitalLicences) {
    assert.ok(notices.includes(normalize(read(`scripts/licenses/${licence}`))), licence)
  }
  assert.ok(notices.includes(normalize(read('scripts/capitals/README.md'))))
  for (const photo of JSON.parse(read('scripts/capitals/photo-sources.json'))) {
    assert.ok(notices.includes(photo.creator), photo.creator)
    assert.ok(notices.includes(photo.source), photo.source)
  }
})

test('source download contains current editable country/capital data and transformations without duplicate photos', () => {
  const files = execFileSync('tar', ['-tf', 'public/third-party-sources.tar'], { cwd: root, encoding: 'utf8' }).trim().split('\n')
  for (const file of files) {
    assert.ok(!file.startsWith('/') && !file.includes('\\') && !file.split('/').includes('..'), `Unsafe archive path: ${file}`)
    assert.ok(!file.split('/').some(part => part.startsWith('._') || part === '.DS_Store'), `Unexpected macOS metadata: ${file}`)
    assert.ok(/^(src\/(data|i18n)\/|scripts\/)/.test(file), file)
  }
  for (const file of files.filter(path => !path.endsWith('/'))) {
    const expected = readFileSync(new URL(file, root))
    assert.deepEqual(
      execFileSync('tar', ['-xOf', 'public/third-party-sources.tar', file], { cwd: root, maxBuffer: expected.length + 1024 }),
      expected,
      file,
    )
  }
  for (const file of ['scripts/licenses/rest-countries-MPL-2.0.txt', 'scripts/atlas/snapshot.json', 'scripts/rarity/snapshot.json', 'scripts/build-atlas.mjs', 'scripts/collect-country-details.mjs', 'src/data/generated/country-details.json', 'src/i18n/locales/en.json', 'src/i18n/locales/de.json']) {
    assert.ok(files.includes(file), file)
  }
  for (const file of [
    ...capitalLicences.map(licence => `scripts/licenses/${licence}`),
    'scripts/capitals/README.md',
    'scripts/capitals/photo-sources.json',
    'scripts/capitals/water-provenance.json',
    'scripts/capitals/water-inputs.json',
    'scripts/capitals/water-osm-inputs.json',
    'scripts/collect-capital-photos.mjs',
    'scripts/collect-capital-osm.py',
    'scripts/build-capital-water.py',
    'src/data/capitals.ts',
    'src/data/capital-additions.json',
    'src/data/capitalWater.ts',
    'src/data/generated/capital-water.json',
    'src/data/generated/capital-portugal.json',
    'src/data/generated/capital-scandinavia.json',
  ]) {
    assert.ok(files.includes(file), file)
  }
  for (const photo of capitalPhotos) {
    assert.ok(!files.includes(photo.localPath), photo.localPath)
    const bytes = readFileSync(new URL(photo.localPath, root))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), photo.sha256, photo.localPath)
  }
})
