import { APP_VERSION } from '../data/releases'
import { parseContinentTraining } from '../domain/continentTraining'
import { parseGameState } from './validate'
import { readStoredPair, replaceStoredPair, BACKUP_RECOVERY_KEY } from './backupRecovery'

export interface BackupFile {
  format: 'terradeck-backup'
  version: 1
  appVersion: string
  exportedAt: string
  main: Record<string, unknown>
  training: Record<string, unknown> | null
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function preserves(input: unknown, output: unknown): boolean {
  if (Array.isArray(input)) return Array.isArray(output) && input.length === output.length &&
    input.every((value, index) => preserves(value, output[index]))
  if (record(input)) return record(output) &&
    Object.entries(input).every(([key, value]) => key in output && preserves(value, output[key]))
  return input === output
}

export function parseBackup(value: unknown): BackupFile {
  if (!record(value) || value.format !== 'terradeck-backup' || value.version !== 1 ||
      typeof value.appVersion !== 'string' || typeof value.exportedAt !== 'string' ||
      !Number.isFinite(Date.parse(value.exportedAt)) || !record(value.main)) {
    throw new Error('Invalid or unsupported backup format')
  }
  const parsed = parseGameState(value.main)
  if (!parsed || !preserves(value.main, parsed)) throw new Error('Invalid or unsupported main save')
  if (value.training !== null && (!record(value.training) ||
      parseContinentTraining(JSON.stringify(value.training)).error)) {
    throw new Error('Invalid or unsupported training save')
  }
  return {
    ...value,
    format: 'terradeck-backup',
    version: 1,
    appVersion: value.appVersion,
    exportedAt: value.exportedAt,
    main: value.main,
    training: record(value.training) ? value.training : null,
  }
}

export function createBackup(storage: Storage): BackupFile {
  if (storage.getItem(BACKUP_RECOVERY_KEY) !== null) throw new Error('A previous restore needs recovery')
  const { main, training } = readStoredPair(storage)
  if (main === null) throw new Error('No saved progress is available')
  return parseBackup({
    format: 'terradeck-backup',
    version: 1,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    main: JSON.parse(main),
    training: training === null ? null : JSON.parse(training),
  })
}

export function restoreBackup(storage: Storage, backup: BackupFile): void {
  const valid = parseBackup(backup)
  replaceStoredPair(storage, {
    main: JSON.stringify(valid.main),
    training: valid.training === null ? null : JSON.stringify(valid.training),
  })
}
