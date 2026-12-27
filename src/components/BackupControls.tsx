import { useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { createBackup, parseBackup, restoreBackup, type BackupFile } from '../persistence/backup'
import { parseGameState } from '../persistence/validate'
import { STORAGE_KEY } from '../persistence/LocalStorageRepository'
import { COUNTRIES } from '../data/countries'

const MAX_BACKUP_BYTES = 50_000_000

async function withSaveLock<T>(action: () => T): Promise<T> {
  if (!navigator.locks) throw new Error('Web Locks are required for backup')
  return navigator.locks.request(`${STORAGE_KEY}:mutation`, action)
}

export function BackupControls({ storageUnavailable, currentCollected, stampsToUnlock }: {
  storageUnavailable: boolean
  currentCollected: number
  stampsToUnlock: number
}) {
  const { t, i18n } = useTranslation()
  const [backup, setBackup] = useState<BackupFile | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const unavailable = storageUnavailable || !navigator.locks

  const download = async () => {
    if (storageUnavailable) {
      setMessage(t('backup.exportError'))
      return
    }
    setMessage('')
    setBusy(true)
    try {
      const value = await withSaveLock(() => createBackup(localStorage))
      const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
      if (blob.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the size limit')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `terradeck-backup-${value.exportedAt.slice(0, 10)}.json`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setMessage(t('backup.downloadStarted'))
    } catch (error) {
      console.error('TerraDeck: backup export failed', error)
      setMessage(t('backup.exportError'))
    } finally { setBusy(false) }
  }

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setBackup(null)
    setMessage('')
    if (!file) return
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the size limit')
      setBackup(parseBackup(JSON.parse(await file.text())))
    } catch (error) {
      console.error('TerraDeck: backup validation failed', error)
      setMessage(t('backup.invalid'))
    }
  }

  const restore = async () => {
    if (!backup || !window.confirm(t('backup.confirm'))) return
    setBusy(true)
    setMessage('')
    try {
      await withSaveLock(() => restoreBackup(localStorage, backup))
      window.location.reload()
    } catch (error) {
      console.error('TerraDeck: backup restore failed', error)
      setMessage(t('backup.restoreError'))
      setBusy(false)
    }
  }
  const state = backup ? parseGameState(backup.main) : null
  const collected = state ? COUNTRIES.filter(country => (state.progress[country.id]?.stamps ?? 0) >= stampsToUnlock).length : 0

  return <details className="settings-backup panel">
    <summary><span><strong>{t('backup.title')}</strong><small>{t('settings.backupHint')}</small></span><span className="settings-expand" aria-hidden="true">+</span></summary>
    <div className="settings-backup-body">
    <p>{t('backup.description')}</p>
    <p className="settings-backup-warning">{t('backup.warning')}</p>
    <p className="settings-backup-current">{t('backup.current', { count: currentCollected })}</p>
    <div className="settings-backup-actions">
      <button type="button" className="btn btn--ghost btn--small" disabled={busy || unavailable} onClick={() => void download()}>{t('backup.export')}</button>
      <label className="settings-file-label">{t('backup.select')} <input type="file" accept=".json,application/json" disabled={busy || unavailable} onChange={event => void choose(event)} /></label>
    </div>
    {storageUnavailable && <p role="alert">{t('backup.exportError')}</p>}
    {!navigator.locks && <p role="alert">{t('backup.locksRequired')}</p>}
    {backup && state && <div className="settings-backup-preview">
      <h3>{t('backup.preview')}</h3>
      <p>{t('backup.date', { date: new Date(backup.exportedAt).toLocaleString(i18n.resolvedLanguage) })}</p>
      <p>{t('backup.collected', { count: collected })}</p>
      <p>{t(state.activeChallenge ? 'backup.challengeYes' : 'backup.challengeNo')}</p>
      <p>{t(backup.training ? 'backup.trainingYes' : 'backup.trainingNo')}</p>
      <button type="button" className="btn btn--primary btn--small" disabled={busy || unavailable} onClick={() => void restore()}>{t('backup.restore')}</button>
    </div>}
    {message && <p role="status">{message}</p>}
    </div>
  </details>
}
