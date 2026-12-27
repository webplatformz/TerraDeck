import { CONTINENT_TRAINING_STORAGE_KEY } from '../domain/continentTraining'

export const BACKUP_RECOVERY_KEY = 'terradeck:backup:recovery:v1'
export const BACKUP_PREVIOUS_KEY = 'terradeck:backup:previous:v1'
const MAIN_KEY = 'terradeck:save:v1'

interface StoredPair {
  main: string | null
  training: string | null
}

export function readStoredPair(storage: Storage): StoredPair {
  return { main: storage.getItem(MAIN_KEY), training: storage.getItem(CONTINENT_TRAINING_STORAGE_KEY) }
}

function restoreValue(storage: Storage, key: string, value: string | null): void {
  if (value === null) storage.removeItem(key)
  else storage.setItem(key, value)
}

export function recoverInterruptedRestore(storage: Storage): boolean {
  const raw = storage.getItem(BACKUP_RECOVERY_KEY)
  if (raw === null) return false
  const value: unknown = JSON.parse(raw)
  if (!value || typeof value !== 'object' || !('main' in value) || !('training' in value) ||
      !(value.main === null || typeof value.main === 'string') ||
      !(value.training === null || typeof value.training === 'string')) {
    throw new Error('The pending backup recovery is unreadable; saved data was preserved.')
  }
  restoreValue(storage, MAIN_KEY, value.main)
  restoreValue(storage, CONTINENT_TRAINING_STORAGE_KEY, value.training)
  storage.removeItem(BACKUP_RECOVERY_KEY)
  return true
}

export function replaceStoredPair(storage: Storage, next: StoredPair): void {
  if (storage.getItem(BACKUP_RECOVERY_KEY) !== null) throw new Error('A previous restore needs recovery.')
  const previous = JSON.stringify(readStoredPair(storage))
  storage.setItem(BACKUP_PREVIOUS_KEY, previous)
  storage.setItem(BACKUP_RECOVERY_KEY, previous)
  try {
    restoreValue(storage, MAIN_KEY, next.main)
    restoreValue(storage, CONTINENT_TRAINING_STORAGE_KEY, next.training)
    storage.removeItem(BACKUP_RECOVERY_KEY)
  } catch (error) {
    try {
      recoverInterruptedRestore(storage)
    } catch (recoveryError) {
      console.error('TerraDeck: backup recovery remains pending', recoveryError)
    }
    throw error
  }
}
