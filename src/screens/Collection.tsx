import { useEffect, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Portal } from '../components/Portal'
import { CardBack, CardFront } from '../components/Card'
import { CountryNotes, ExplorerCard } from '../components/CountryNotes'
import { CONTINENTS } from '../data/continents'
import { ARCHIVED_COUNTRIES, COUNTRIES, type Country } from '../data/countries'
import type { ContinentId } from '../domain/types'
import { isDiscovered } from '../domain/discovery'
import { displayedStamps } from '../domain/mastery'
import type { Game } from '../game/useGame'
import { useContent } from '../i18n/useContent'
import { capitalEligible, capitalExpertStatus } from '../domain/capitalDiscovery'
import { CapitalSection } from '../components/CapitalSection'
import { CapitalSearch } from './CapitalSearch'
import { CapitalCityView } from '../components/CapitalCityView'

export function Collection({ game }: { game: Game }) {
  const { state, config } = game
  const { t } = useTranslation()
  const { countryName, continentName } = useContent()
  const [filter, setFilter] = useState<ContinentId | 'all'>('all')
  const [stampFilter, setStampFilter] = useState<number | 'all'>('all')
  const [open, setOpen] = useState<Country | null>(null)
  const [capitalView, setCapitalView] = useState<'search' | 'city' | null>(null)
  const [returnToNotes, setReturnToNotes] = useState(false)
  const closeCapital = () => { setCapitalView(null); setReturnToNotes(true) }
  const closeCard = () => { setOpen(null); setCapitalView(null); setReturnToNotes(false) }
  const [resetting, setResetting] = useState(false)
  const [resetMessage, setResetMessage] = useState('')
  const reset = async (scope: ContinentId | 'all') => {
    const label = scope === 'all' ? t('collection.resetAll') : t('collection.resetContinent', { continent: continentName(scope) })
    if (!window.confirm(t('collection.resetConfirm', { scope: label }))) return
    setResetting(true)
    setResetMessage('')
    try {
      const saved = await game.resetCollection(scope)
      if (saved) setResetMessage(t('collection.resetDone', { scope: label }))
    } finally { setResetting(false) }
  }
  const stampsOf = (c: Country) => state.progress[c.id]?.stamps ?? 0
  const expertOf = (c: Country) => capitalExpertStatus(state, c.id, config.stampsToUnlock)
  const matchesStamps = (c: Country) => stampFilter === 'all' ||
    displayedStamps(stampsOf(c)) + (expertOf(c) === 'earned' ? 1 : 0) === stampFilter
  const isCollected = (c: Country) => stampsOf(c) >= config.stampsToUnlock
  const collected = COUNTRIES.filter(isCollected).length
  const shown = COUNTRIES.filter(c => (filter === 'all' || c.continent === filter) && matchesStamps(c))
  const archived = ARCHIVED_COUNTRIES.filter(c => isDiscovered(state, c.id) && matchesStamps(c))
  const isArchived = (c: Country) => ARCHIVED_COUNTRIES.some(entry => entry.id === c.id)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (capitalView) closeCapital()
        else closeCard()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, capitalView])

  return (
    <div className="collection">
      <header className="page-header">
        <p className="eyebrow">{t('collection.eyebrow')}</p>
        <h1>
          <Trans i18nKey="collection.cardsCount" values={{ collected, total: COUNTRIES.length }} components={{ muted: <span className="muted" /> }} />
        </h1>
      </header>

      <div className="chips" role="tablist" aria-label={t('collection.filter')}>
        {[{ id: 'all' as const, name: t('collection.all') }, ...CONTINENTS.map((c) => ({ id: c.id, name: continentName(c.id) }))].map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={filter === c.id} className={`chip${filter === c.id ? ' is-active' : ''}`} onClick={() => setFilter(c.id)}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="collection-stamp-filter" role="group" aria-label={t('collection.levelFilter')}>
        <span className="collection-stamp-filter-label">{t('collection.level')}</span>
        <div className="collection-stamp-options">
          {([
            { value: 'all', label: t('collection.all') },
            { value: 0, label: t('collection.noLevel'), numeral: '0' },
            { value: 1, label: t('stamp.visitor'), numeral: 'I' },
            { value: 2, label: t('stamp.explorer'), numeral: 'II' },
            { value: 3, label: t('stamp.expert'), numeral: 'III' },
          ] as const).map(({ value, label, ...seal }) => (
            <button key={value} type="button" className={`collection-level-option${stampFilter === value ? ' is-active' : ''}`}
              aria-pressed={stampFilter === value} onClick={() => setStampFilter(value)}>
              {'numeral' in seal && <span className={`collection-level-seal collection-level-seal--${value}`} aria-hidden="true">{seal.numeral}</span>}
              {label}
            </button>
          ))}
        </div>
      </div>

      <details className="collection-reset panel">
        <summary>{t('collection.learnAgain')}</summary>
        <p>{t('collection.resetDescription')}</p>
        <div className="collection-reset-actions">
          <button type="button" className="btn btn--ghost btn--small" disabled={resetting} onClick={() => void reset('all')}>
            {t('collection.resetAll')}
          </button>
          {CONTINENTS.map(continent => (
            <button key={continent.id} type="button" className="btn btn--ghost btn--small" disabled={resetting} onClick={() => void reset(continent.id)}>
              {t('collection.resetContinent', { continent: continentName(continent.id) })}
            </button>
          ))}
        </div>
      </details>
      {resetMessage && <p className="collection-reset-status" role="status">{resetMessage}</p>}

      {shown.length === 0 && <p className="collection-empty" role="status">{t('collection.noMatchingCountries')}</p>}
      <ul className="card-grid">
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" className="card-button" onClick={() => { setOpen(c); setCapitalView(null); setReturnToNotes(false) }}>
              {isCollected(c) ? <CardFront country={c} size="sm" expert={expertOf(c)} /> : <CardBack country={c} stamps={stampsOf(c)} expert={expertOf(c)} discovered={isDiscovered(state, c.id)} size="sm" />}
            </button>
          </li>
        ))}
      </ul>

      {archived.length > 0 && (
        <section className="collection-archive" aria-labelledby="archive-title">
          <h2 id="archive-title">{t('collection.archiveTitle')}</h2>
          <p>{t('collection.archiveDescription')}</p>
          <ul className="card-grid">
            {archived.map(c => (
              <li key={c.id}>
                <button type="button" className="card-button" onClick={() => setOpen(c)}>
                  {isCollected(c) ? <CardFront country={c} size="sm" /> : <CardBack country={c} stamps={stampsOf(c)} discovered size="sm" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {open && (
        <Portal>
        <div className="modal" role="dialog" aria-modal="true" aria-label={countryName(open.id)} onClick={closeCard}>
          <div className={`modal-body${capitalView ? ' modal-body--capital' : ''}`} onClick={(e) => e.stopPropagation()}>
            {isArchived(open) && <p className="modal-note">{t('collection.archivedCard')}</p>}
            {capitalView === 'search' ? <CapitalSearch country={open} game={game} onClose={closeCapital} />
              : capitalView === 'city' ? <CapitalCityView country={open} onClose={closeCapital} /> : isCollected(open) ? (
              <ExplorerCard key={open.id} country={open} expert={expertOf(open)} initialShowNotes={returnToNotes}
                capitalSection={capitalEligible(state, open.id, config.stampsToUnlock) &&
                  <CapitalSection country={open} game={game} onFind={() => setCapitalView('search')} onView={() => setCapitalView('city')} />} />
            ) : stampsOf(open) > 0 ? (
              <CountryNotes country={open} expert={expertOf(open)} />
            ) : (
              <>
                <CardBack country={open} stamps={stampsOf(open)} expert={expertOf(open)} discovered={isDiscovered(state, open.id)} size="lg" />
                <p className="modal-note">
                  {isArchived(open)
                    ? t('collection.archivedProgress')
                    : isDiscovered(state, open.id)
                    ? t('collection.moreStamps', { count: config.stampsToUnlock - stampsOf(open) })
                    : t('collection.notDiscovered')}
                </p>
              </>
            )}
            <button type="button" className="btn btn--ghost" onClick={closeCard}>
              {t('common.close')}
            </button>
          </div>
        </div>
        </Portal>
      )}
    </div>
  )
}
