import { geoDistance } from 'd3-geo'
import { capitalForCountry } from '../data/capitals'
import type { GameState } from './types'
import { UTC_DAY_MS } from './dailyTour'

export const CAPITAL_RADIUS_KM = 25
export const CAPITAL_DAILY_ATTEMPTS = 5
export const EARTH_RADIUS_KM = 6371.0088
export type CapitalPin = [number, number]
export interface CapitalSearch {
  [key: string]: unknown
  pin?: CapitalPin
  lastMiss?: CapitalPin
  confirmed?: boolean
}
export interface CapitalDiscovery {
  [key: string]: unknown
  version: 1 | 2
  day: string
  used: number
  revision: number
  found: Record<string, number>
  searches: Record<string, CapitalSearch>
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const count = (v: unknown): v is number => Number.isSafeInteger(v) && typeof v === 'number' && v >= 0
export const isCapitalPin = (v: unknown): v is CapitalPin =>
  Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number' &&
  Number.isFinite(v[0]) && Number.isFinite(v[1]) && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90

export function isCapitalDiscovery(v: unknown): v is CapitalDiscovery {
  return record(v) && (v.version === 1 || v.version === 2) &&
    !(v.version === 1 && Object.prototype.hasOwnProperty.call(v, 'legacyV1')) && typeof v.day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.day) && Number.isFinite(Date.parse(`${v.day}T00:00:00Z`)) &&
    new Date(`${v.day}T00:00:00Z`).toISOString().slice(0, 10) === v.day &&
    count(v.used) && v.used <= CAPITAL_DAILY_ATTEMPTS && count(v.revision) &&
    record(v.found) && Object.values(v.found).every(at => count(at) && at <= 8_640_000_000_000_000) &&
    record(v.searches) && Object.values(v.searches).every(s => record(s) &&
      (s.pin === undefined || isCapitalPin(s.pin)) && (s.lastMiss === undefined || isCapitalPin(s.lastMiss)) &&
      (s.confirmed === undefined || typeof s.confirmed === 'boolean'))
}

export function capitalEligible(state: GameState, id: string, stampsToUnlock: number): boolean {
  return !!capitalForCountry(id) && (state.progress[id]?.stamps ?? 0) >= stampsToUnlock
}
export function capitalFound(state: GameState, id: string): boolean {
  return isCapitalDiscovery(state.capitals) && state.capitals.found[id] !== undefined
}
export function capitalExpertStatus(state: GameState, id: string, stampsToUnlock: number): 'earned' | 'not-earned' | 'unavailable' | undefined {
  if (!capitalForCountry(id)) return undefined
  if (!capitalEligible(state, id, stampsToUnlock)) return 'not-earned'
  if (state.capitals !== undefined && !isCapitalDiscovery(state.capitals)) return 'unavailable'
  return capitalFound(state, id) ? 'earned' : 'not-earned'
}
export function capitalRemaining(state: GameState, now: number): number {
  if (state.capitals !== undefined && !isCapitalDiscovery(state.capitals)) return 0
  const day = new Date(now).toISOString().slice(0, 10)
  return CAPITAL_DAILY_ATTEMPTS - (isCapitalDiscovery(state.capitals) && state.capitals.day >= day ? state.capitals.used : 0)
}
export function capitalResetAt(state: GameState, now: number): number {
  const today = Math.floor(now / UTC_DAY_MS) * UTC_DAY_MS
  const savedDay = isCapitalDiscovery(state.capitals) ? Date.parse(`${state.capitals.day}T00:00:00Z`) : today
  return Math.max(today, savedDay) + UTC_DAY_MS
}
export function capitalHit(pin: CapitalPin, target: readonly [number, number]): boolean {
  return geoDistance(pin, [...target]) * EARTH_RADIUS_KM <= CAPITAL_RADIUS_KM + 1e-9
}

export function migrateCapitalDiscovery(saved: CapitalDiscovery): CapitalDiscovery {
  if (saved.version === 2) return saved
  return { ...saved, version: 2, legacyV1: saved }
}

function current(state: GameState, now: number): CapitalDiscovery {
  if (state.capitals !== undefined && !isCapitalDiscovery(state.capitals)) {
    throw new Error('Capital discovery data is incompatible or invalid and has been preserved.')
  }
  const day = new Date(now).toISOString().slice(0, 10)
  const saved = state.capitals ? migrateCapitalDiscovery(state.capitals) : { version: 2 as const, day, used: 0, revision: 0, found: {}, searches: {} }
  return saved.day < day ? { ...saved, day, used: 0 } : saved
}

export function placeCapitalPin(state: GameState, id: string, pin: CapitalPin, now: number, stampsToUnlock: number): GameState {
  if (!capitalEligible(state, id, stampsToUnlock) || capitalFound(state, id)) throw new Error('This capital search is not available.')
  if (!isCapitalPin(pin)) throw new Error('Invalid capital coordinates.')
  const capitals = current(state, now)
  return { ...state, capitals: { ...capitals, revision: capitals.revision + 1,
    searches: { ...capitals.searches, [id]: { ...capitals.searches[id], pin: [...pin], confirmed: false } } } }
}

export function submitCapitalPin(state: GameState, id: string, revision: number, now: number, stampsToUnlock: number): GameState {
  const capitals = current(state, now)
  if (capitals.revision !== revision || capitalFound(state, id)) return state
  if (!capitalEligible(state, id, stampsToUnlock)) throw new Error('This capital search is not available.')
  if (!capitalRemaining(state, now)) throw new Error('No capital attempts remain today.')
  const search = capitals.searches[id]
  const capital = capitalForCountry(id)
  if (!search?.pin || !capital) throw new Error('Choose a location before confirming.')
  if (search.confirmed) return state
  const correct = capitalHit(search.pin, capital.coordinates)
  return { ...state, capitals: { ...capitals, used: capitals.used + (correct ? 0 : 1), revision: capitals.revision + 1,
    found: correct ? { ...capitals.found, [id]: now } : capitals.found,
    searches: { ...capitals.searches, [id]: { ...search, confirmed: true, lastMiss: correct ? undefined : search.pin } } } }
}

/** Quantize the vector in the displayed projection, not geographic longitude/latitude. */
export function capitalDirection(from: readonly number[], to: readonly number[]): number {
  return (Math.round(Math.atan2((to[0] ?? 0) - (from[0] ?? 0), (from[1] ?? 0) - (to[1] ?? 0)) / (Math.PI / 4)) + 8) % 8
}
