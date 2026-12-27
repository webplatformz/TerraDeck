import type { GameState } from '../domain/types'
import type { ProgressRepository } from './ProgressRepository'
import { parseGameState } from './validate'
import { BACKUP_RECOVERY_KEY, recoverInterruptedRestore } from './backupRecovery'

export const STORAGE_KEY = 'terradeck:save:v1'

export class UnsupportedSaveVersionError extends Error {
  constructor() {
    super('This progress was created by a newer version and has been preserved.')
    this.name = 'UnsupportedSaveVersionError'
  }
}

function assertSupportedVersion(raw: string | null): void {
  if (raw === null) return
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return
  }
  if (typeof value === 'object' && value !== null && !Array.isArray(value) &&
      'schemaVersion' in value && typeof value.schemaVersion === 'number' && value.schemaVersion > 1) {
    throw new UnsupportedSaveVersionError()
  }
}

export class LocalStorageRepository implements ProgressRepository {
  private memory: GameState | null = null
  private queue: Promise<unknown> = Promise.resolve()
  private warnedAboutLocks = false
  private storageUnavailable = false
  constructor(
    private readonly storage?: Storage,
    private readonly key: string = STORAGE_KEY,
  ) {}

  hasUnavailableStorage(): boolean {
    return this.storageUnavailable
  }

  async load(): Promise<GameState | null> {
    if (this.storageUnavailable) return this.memory
    let raw: string | null
    try {
      raw = this.getStorage().getItem(this.key)
    } catch (error) {
      this.storageUnavailable = true
      console.warn('TerraDeck: could not load progress; playing in memory', error)
      return null
    }
    if (raw === null) return null
    assertSupportedVersion(raw)
    const state = this.parse(raw)
    if (!state) this.backupCorrupt(raw)
    return state
  }

  async save(state: GameState): Promise<void> {
    if (this.storageUnavailable) {
      this.memory = state
      return
    }
    try {
      assertSupportedVersion(this.getStorage().getItem(this.key))
      this.getStorage().setItem(this.key, JSON.stringify(state))
    } catch (err) {
      if (err instanceof UnsupportedSaveVersionError) throw err
      this.storageUnavailable = true
      // Quota exceeded or storage disabled (e.g. some private modes): keep playing in memory.
      console.warn('TerraDeck: could not save progress', err)
    }
    this.memory = state
  }

  async clear(): Promise<void> {
    if (this.storageUnavailable) {
      this.memory = null
      return
    }
    try {
      assertSupportedVersion(this.getStorage().getItem(this.key))
      this.getStorage().removeItem(this.key)
    } catch (error) {
      if (error instanceof UnsupportedSaveVersionError) throw error
      console.warn('TerraDeck: could not clear saved progress', error)
    }
    this.memory = null
  }

  update(fallback: () => GameState, change: (state: GameState) => GameState, options?: { durable: boolean }): Promise<GameState> {
    const apply = async () => {
      if (this.key === STORAGE_KEY && !this.storageUnavailable) {
        let canReadRecovery = true
        try {
          this.getStorage().getItem(BACKUP_RECOVERY_KEY)
        } catch (error) {
          console.warn('TerraDeck: could not read backup recovery data', error)
          canReadRecovery = false
          this.storageUnavailable = true
        }
        if (canReadRecovery && recoverInterruptedRestore(this.getStorage()) && typeof window !== 'undefined') {
          window.dispatchEvent(new Event('terradeck:backup-recovered'))
        }
      }
      let saved: GameState | null
      if (options?.durable) {
        if (this.storageUnavailable) throw new Error('Persistent storage is unavailable.')
        const raw = this.getStorage().getItem(this.key)
        assertSupportedVersion(raw)
        saved = raw === null ? null : this.parse(raw)
        if (raw !== null && !saved) throw new Error('Saved progress is unreadable and has been preserved.')
      } else saved = await this.load()
      const before = saved ?? fallback()
      const next = change(before)
      // Recovery is produced while reading. Commit it under the same transaction
      // even when the game mutation is a no-op, so its UTC reward bound cannot drift.
      if (!saved || next !== before || saved.dailyTours?.recoveryNotice || saved.dailyTours?.blocked) {
        if (options?.durable) this.getStorage().setItem(this.key, JSON.stringify(next))
        else await this.save(next)
      }
      this.memory = next
      return next
    }
    const run = async (): Promise<GameState> => {
      if (typeof navigator !== 'undefined' && navigator.locks) {
        return await navigator.locks.request(`${this.key}:mutation`, apply)
      }
      if (options?.durable) throw new Error('Capital searches require Web Locks for safe saved progress. Use a supported browser.')
      if (!this.warnedAboutLocks) {
        console.warn('TerraDeck: Web Locks unavailable; use only one tab to avoid concurrent save changes')
        this.warnedAboutLocks = true
      }
      return apply()
    }
    const result = this.queue.then(run)
    this.queue = result.catch((error: unknown) => {
      console.error('TerraDeck: progress transaction failed', error)
    })
    return result
  }

  subscribe(listener: (state: GameState | null) => void): () => void {
    const onStorage = (e: StorageEvent) => {
      if ((e.key !== this.key && e.key !== null) || e.storageArea !== this.getStorage()) return
      // Read the latest value: queued storage events can already be obsolete.
      void this.load().then(state => {
        this.memory = state
        listener(state)
      }).catch((error: unknown) => {
        console.error('TerraDeck: could not refresh saved progress', error)
        listener(null)
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }

  private parse(raw: string): GameState | null {
    try {
      return parseGameState(JSON.parse(raw))
    } catch {
      return null
    }
  }

  private getStorage(): Storage {
    return this.storage ?? window.localStorage
  }

  private backupCorrupt(raw: string) {
    try {
      this.getStorage().setItem(`${this.key}:corrupt:${Date.now()}`, raw)
    } catch {
      // Ignore: losing an unreadable save is acceptable.
    }
    try {
      this.getStorage().removeItem(this.key)
    } catch (error) {
      console.warn('TerraDeck: could not remove unreadable progress', error)
    }
  }
}
