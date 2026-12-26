import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { geoContains, geoDistance, geoPath } from 'd3-geo'
import { CAPITALS } from '../src/data/capitals.ts'
import { CAPITAL_WATER } from '../src/data/capitalWater.ts'
import { COUNTRY_BY_ID } from '../src/data/countries.ts'
import { loadWorld } from '../src/data/world.ts'
import { capitalMapFeature, capitalMapProjection } from '../src/map/capitalProjection.ts'

const snapshot = JSON.parse(readFileSync(new URL('../scripts/capitals/water-osm-inputs.json', import.meta.url), 'utf8'))
const mainRivers = [
  { country: 'de', output: 'Spree', source: ['Spree', 'Müggelspree'] },
  { country: 'de', output: 'Havel', source: ['Havel'], radius: 0.3 },
  { country: 'de', output: 'Dahme', source: ['Dahme'], radius: 0.35 },
  { country: 'fr', output: 'Seine', source: ['La Seine', 'Seine'] },
  { country: 'fr', output: 'Marne', source: ['La Marne', 'Marne'], radius: 0.25 },
  { country: 'at', output: 'Danube', source: ['Donau'] },
  { country: 'at', output: 'Danube Canal', source: ['Donaukanal'] },
  { country: 'at', output: 'Vienna River', source: ['Wien'] },
  { country: 'it', output: 'Tiber', source: ['Tevere', 'Fiume Tevere'] },
  { country: 'it', output: 'Aniene', source: ['Aniene', 'Fiume Aniene'], radius: 0.16 },
  { country: 'es', output: 'Manzanares', source: ['Río Manzanares'] },
  { country: 'pt', output: 'Tagus', source: ['Rio Tejo'], radius: 0.5 },
  { country: 'cz', output: 'Vltava', source: ['Vltava'] },
  { country: 'sk', output: 'Danube', source: ['Donau'], radius: 0.15 },
  { country: 'hu', output: 'Danube', source: ['Donau'] },
  { country: 'pl', output: 'Vistula', source: ['Wisła'] },
]

function nearestRiverKm(point, geometry) {
  const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates
  const scaleX = 111.195 * Math.cos(point[1] * Math.PI / 180)
  let nearest = Infinity
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const a = [(line[i - 1][0] - point[0]) * scaleX, (line[i - 1][1] - point[1]) * 111.195]
      const b = [(line[i][0] - point[0]) * scaleX, (line[i][1] - point[1]) * 111.195]
      const dx = b[0] - a[0], dy = b[1] - a[1]
      const length = dx * dx + dy * dy
      const t = length ? Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dy) / length)) : 0
      nearest = Math.min(nearest, Math.hypot(a[0] + t * dx, a[1] + t * dy))
    }
  }
  return nearest
}

test('every capital has a country map and an on-screen projected location', async () => {
  const world = await loadWorld()
  for (const capital of CAPITALS) {
    const country = COUNTRY_BY_ID[capital.countryId]
    assert.ok(country, capital.countryId)
    const mainland = world.mainland.get(country.mapName)
    assert.ok(mainland, `${capital.countryId}: country map missing`)
    const feature = capitalMapFeature(mainland)
    const point = capitalMapProjection(feature)([...capital.coordinates])
    assert.ok(point && point.every(Number.isFinite)
      && point[0] >= 0 && point[0] <= 600 && point[1] >= 0 && point[1] <= 480,
    `${capital.countryId}: capital offscreen`)
  }
})

test('major rivers and lakes remain available across all capital maps', () => {
  const expected = {
    ch: ['Aare', 'Zürichsee', 'Vierwaldstättersee'],
    de: ['Spree', 'Havel', 'Neckar', 'CHIEMSEE'],
    fr: ['Seine', 'Marne', 'Saône', "Lac d' Annecy"],
    at: ['Danube', 'Danube Canal', 'Vienna River', 'Neusiedlersee'],
    it: ['Tiber', 'Aniene', 'Arno', 'Trasimeno'],
    es: ['Manzanares', 'Júcar', 'Segura', 'Embalse de Entrepeñas'],
    pt: ['Tagus', 'Mondego', 'Sado'],
    cz: ['Vltava', 'Elbe', 'Sázava'],
    sk: ['Danube', 'Váh', 'Hron'],
    hu: ['Danube', 'Tisa', 'Balaton'],
    pl: ['Vistula', 'Oder', 'Narew'],
    ug: ['Victoria Nile', 'Nyanza'],
    ml: ['Niger'],
    ne: ['Niger'],
    td: ['Chari', 'Logone'],
    ng: ['Niger', 'Bénoué'],
    et: ['Abay', 'Tana'],
    am: ['Sevan'],
    ge: ['Kura'],
  }
  for (const [country, names] of Object.entries(expected)) {
    for (const name of names) {
      assert.ok(CAPITAL_WATER.features.some(f => f.properties.name === name && f.properties.countryIds.includes(country)),
        `${name} is missing from ${country}`)
    }
  }
  for (const name of ['Seine', 'Tiber', 'Vltava', 'Vistula']) {
    assert.deepEqual(CAPITAL_WATER.features.filter(f => f.properties.name === name).map(f => f.id), [`osm-${name}`])
  }
  assert.deepEqual(CAPITAL_WATER.features.filter(f => f.properties.name === 'Danube').map(f => f.id), ['river-389', 'osm-Danube'])
  const downstream = CAPITAL_WATER.features.find(f => f.id === 'river-389')
  assert.ok(downstream)
  assert.ok(nearestRiverKm([20.4569, 44.8178], downstream.geometry) < 10, 'Danube continuation should reach Belgrade')
})

test('capital-area rivers follow their detailed source through the displayed country', async () => {
  const world = await loadWorld()
  for (const river of mainRivers) {
    const capital = CAPITALS.find(c => c.countryId === river.country)
    const worldFeature = world.mainland.get(COUNTRY_BY_ID[river.country].mapName)
    const mainland = worldFeature && capitalMapFeature(worldFeature)
    const feature = CAPITAL_WATER.features.find(f => f.id === `osm-${river.output}`)
    assert.ok(capital && mainland && feature, river.output)
    let samples = 0
    for (const way of snapshot.ways.filter(way => river.source.includes(way.name))) {
      for (let i = 0; i < way.coordinates.length; i += 8) {
        const point = way.coordinates[i]
        if (Math.abs(point[0] - capital.coordinates[0]) >= (river.radius ?? 0.08)
          || Math.abs(point[1] - capital.coordinates[1]) >= (river.radius ?? 0.08)
          || !geoContains(mainland, point)) continue
        const distance = nearestRiverKm(point, feature.geometry)
        assert.ok(distance < 0.1, `${river.output} deviates ${distance.toFixed(3)} km from source at ${point}`)
        samples++
      }
    }
    assert.ok(samples >= 2, `Insufficient source points near ${river.output}`)
  }
})

test('Portugal uses a mainland-focused coastline containing Lisbon', async () => {
  const world = await loadWorld()
  const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID.pt.mapName))
  const capital = CAPITALS.find(c => c.countryId === 'pt')
  assert.ok(geoContains(feature, [...capital.coordinates]))
  const [[x0, y0], [x1, y1]] = geoPath(capitalMapProjection(feature)).bounds(feature)
  assert.ok(x1 - x0 > 100 && y1 - y0 > 300, 'Portugal mainland should fill the map frame')
})

test('new capital locations fit their maps, with Copenhagen close to the coastline', async () => {
  const world = await loadWorld()
  for (const id of ['nl', 'be', 'dk', 'se', 'no', 'fi', 'ie', 'gb', 'is', 'ee', 'lv', 'lt', 'gr', 'si', 'hr', 'ba', 'rs', 'ro', 'bg', 'ua']) {
    const capital = CAPITALS.find(c => c.countryId === id)
    const country = COUNTRY_BY_ID[id]
    assert.ok(capital && country, id)
    const mainland = world.mainland.get(country.mapName)
    assert.ok(mainland, id)
    const feature = capitalMapFeature(mainland)
    const point = capitalMapProjection(feature)([...capital.coordinates])
    assert.ok(point && point[0] >= 0 && point[0] <= 600 && point[1] >= 0 && point[1] <= 480, `${id}: capital offscreen`)
    if (id === 'dk') {
      const positions = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
      const nearest = Math.min(...positions.flat(2).map(p => geoDistance(p, [...capital.coordinates]) * 6371))
      assert.ok(nearest < 2, `Copenhagen is ${nearest.toFixed(1)} km from the coastline`)
    } else {
      assert.ok(geoContains(feature, [...capital.coordinates]), `${id}: capital outside the country shape`)
    }
  }
})

test('Norway capital map focuses on the mainland rather than Svalbard', async () => {
  const world = await loadWorld()
  const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID.no.mapName))
  assert.ok(geoContains(feature, [10.7389, 59.9133]))
  assert.equal(geoContains(feature, [15.6, 78.2]), false)
  const [[x0, y0], [x1, y1]] = geoPath(capitalMapProjection(feature)).bounds(feature)
  assert.ok(y1 - y0 > 300 && x1 - x0 > 100)
})

test('new African and Caucasus capital locations fit inside their country maps', async () => {
  const world = await loadWorld()
  for (const id of ['ma', 'dz', 'tn', 'ug', 'mr', 'rw', 'zm', 'zw', 'ml', 'bf', 'ne', 'td', 'ng', 'gh', 'tg', 'et', 'ke', 'am', 'ge', 'bw']) {
    const capital = CAPITALS.find(c => c.countryId === id)
    const mainland = world.mainland.get(COUNTRY_BY_ID[id].mapName)
    assert.ok(capital && mainland, id)
    const feature = capitalMapFeature(mainland)
    const point = capitalMapProjection(feature)([...capital.coordinates])
    assert.ok(point && point[0] >= 0 && point[0] <= 600 && point[1] >= 0 && point[1] <= 480, `${id}: capital offscreen`)
    assert.ok(point[1] >= 64, `${id}: the flag pin would be clipped at the top`)
    assert.ok(geoContains(feature, [...capital.coordinates]), `${id}: capital outside the country shape`)
  }
})

test('new European and Asian capitals fit within their map shapes and flag margins', async () => {
  const world = await loadWorld()
  for (const id of ['lu', 'mk', 'al', 'me', 'md', 'by', 'af', 'pk', 'in', 'np', 'bt', 'bd', 'cn', 'mn', 'kr', 'vn', 'la', 'kh', 'th', 'mm',
    'ir', 'iq', 'jo', 'tr', 'sa', 'om', 'qa', 'ae', 'az', 'uz']) {
    const capital = CAPITALS.find(c => c.countryId === id)
    const mainland = world.mainland.get(COUNTRY_BY_ID[id].mapName)
    assert.ok(capital && mainland, id)
    const feature = capitalMapFeature(mainland)
    const point = capitalMapProjection(feature)([...capital.coordinates])
    assert.ok(point && point[0] >= 0 && point[0] <= 560 && point[1] >= 64 && point[1] <= 480, `${id}: capital or flag offscreen`)
    assert.ok(geoContains(feature, [...capital.coordinates]), `${id}: capital outside the country shape`)
  }
})

test('area-ranked capital locations fit their country maps and flag margins', async () => {
  const world = await loadWorld()
  for (const id of ['ru', 'ca', 'us', 'br', 'au', 'ar', 'kz', 'cd', 'mx', 'sd', 'ly', 'pe', 'co', 'tz', 've',
    'na', 'mz', 'cl', 'cf', 'ss', 'mg', 'tm', 'cm', 'pg', 'py', 'jp', 'ph', 'cg', 'ec', 'nz']) {
    const capital = CAPITALS.find(c => c.countryId === id)
    const mainland = world.mainland.get(COUNTRY_BY_ID[id].mapName)
    assert.ok(capital && mainland, id)
    const feature = capitalMapFeature(mainland)
    const point = capitalMapProjection(feature)([...capital.coordinates])
    assert.ok(point && point[0] >= 0 && point[0] <= 560 && point[1] >= 64 && point[1] <= 480, `${id}: capital or flag offscreen`)
    assert.ok(geoContains(feature, [...capital.coordinates]), `${id}: capital outside the country shape`)
    if (id === 'mz') assert.ok(point[1] < 340, 'Maputo should remain above the phone-sized map controls')
  }
})

test('Ecuador capital map focuses on the mainland rather than the Galápagos', async () => {
  const world = await loadWorld()
  const feature = capitalMapFeature(world.mainland.get(COUNTRY_BY_ID.ec.mapName))
  const [[x0], [x1]] = geoPath(capitalMapProjection(feature)).bounds(feature)
  assert.ok(x1 - x0 > 200, 'Ecuador mainland should fill the map rather than be reduced by distant islands')
  assert.ok(geoContains(feature, [-78.5125, -0.22]), 'Quito should remain inside the focused map')
})
