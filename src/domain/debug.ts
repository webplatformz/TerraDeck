import type { GameConfig } from './config'
import type { GameState, RosterEntry } from './types'
import { isCapitalDiscovery } from './capitalDiscovery'

export function addDebugPack(state: GameState, code: string, roster: readonly RosterEntry[], config: GameConfig): GameState {
  const countryId = code.trim().toLowerCase()
  if (countryId && (!/^[a-z]{2}$/.test(countryId) || !roster.some(c => c.id === countryId))) {
    throw new Error('Debug country code must identify a playable country')
  }

  const packs = Math.min(state.packs + 1, config.maxPacks)
  return {
    ...state, packs,
    refillAt: packs === config.maxPacks ? null : state.refillAt,
    ...(countryId ? { debugCountryId: countryId } : {}),
  }
}

export function refillDebugCapitalAttempts(state: GameState): GameState {
  if (state.capitals === undefined) return state
  if (!isCapitalDiscovery(state.capitals)) throw new Error('Capital discovery data is incompatible or invalid and has been preserved.')
  if (state.capitals.used === 0) return state
  return { ...state, capitals: { ...state.capitals, used: 0, revision: state.capitals.revision + 1 } }
}
