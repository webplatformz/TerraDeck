import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import details from '../data/generated/country-details.json'
import { useContent } from '../i18n/useContent'
import { CardFront } from './Card'
import { Flag } from './Flag'
import { RarityBadge } from './RarityBadge'
import { COUNTRY_STORIES } from '../data/countryStories'
import { FullscreenDialog } from './FullscreenDialog'
import type { ReactNode } from 'react'

function FlagDialog({ country, onClose }: { country: Country; onClose: () => void }) {
  const { t } = useTranslation()
  const { countryName } = useContent()
  const name = countryName(country.id)
  return <FullscreenDialog className="flag-dialog" label={t('notes.flagDialog', { country: name })} onClose={onClose}>
      <button type="button" className="flag-dialog-close" onClick={onClose} autoFocus aria-label={t('common.close')}>×</button>
      <figure>
        <Flag countryId={country.id} />
        <figcaption>{name}</figcaption>
      </figure>
  </FullscreenDialog>
}

function CardFact({ text, fun = false }: { text: string; fun?: boolean }) {
  const { t } = useTranslation()
  return (
    <section className={`country-notes-fact${fun ? ' country-notes-fact--fun' : ''}`}>
      {fun && <h4>{t('notes.funFact')}</h4>}
      {text.length > 120 ? (
        <details className="card-fact-expand">
          <summary><span className="card-fact-preview">{text}</span><span className="card-fact-more">{t('notes.seeMore')}</span><span className="card-fact-less">{t('notes.seeLess')}</span></summary>
          <p className="card-fact">{text}</p>
        </details>
      ) : <p className="card-fact">{text}</p>}
    </section>
  )
}

export function CountryNotes({ country, explorer = false, capitalSection, expert }: { country: Country; explorer?: boolean; capitalSection?: ReactNode; expert?: 'earned' | 'not-earned' | 'unavailable' }) {
  const { t, i18n } = useTranslation()
  const [flagOpen, setFlagOpen] = useState(false)
  const content = useContent()
  const entry = details.countries[country.id as keyof typeof details.countries]
  const locale = i18n.resolvedLanguage === 'de' ? 'de' : 'en'
  const stories = COUNTRY_STORIES[country.id]
  if (!explorer) return <CardFront country={country} size="lg" visitor expert={expert} />

  return (
    <article className={`card card--front card--lg country-notes rarity--${country.rarity}`} aria-label={t('notes.explorer')}>
      <div className="card-inner">
      <div className="card-top">
        <span className="card-continent">{content.continentName(country.continent)} - {country.id.toUpperCase()}</span>
        <RarityBadge rarity={country.rarity} />
      </div>
      <div className="country-notes-scroll" tabIndex={0}>
      <header className="country-notes-heading">
        <button type="button" className="country-notes-flag" aria-label={t('notes.enlargeFlag', { country: content.countryName(country.id) })}
          onClick={event => { event.stopPropagation(); setFlagOpen(true) }}>
          <Flag countryId={country.id} />
        </button>
        <div>
          <h3>{content.countryName(country.id)}</h3>
        </div>
      </header>
      <dl className="country-notes-grid">
          <div><dt>{t('notes.selectedLanguages')}</dt><dd>{entry[locale].languages}</dd></div>
          <div><dt>{t('notes.currency')}</dt><dd>{entry[locale].currencies}</dd></div>
      </dl>
      {capitalSection}
      {stories?.detail && <CardFact text={stories.detail[locale]} />}
      {stories?.fun && <CardFact text={stories.fun[locale]} fun />}
      </div>
      </div>
      {flagOpen && <FlagDialog country={country} onClose={() => setFlagOpen(false)} />}
    </article>
  )
}

export function ExplorerCard({ country, capitalSection, expert, initialShowNotes = false }: { country: Country; capitalSection?: ReactNode; expert?: 'earned' | 'not-earned' | 'unavailable'; initialShowNotes?: boolean }) {
  const [showNotes, setShowNotes] = useState(initialShowNotes)
  const card = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()
  useEffect(() => {
    if (initialShowNotes) card.current?.querySelector<HTMLButtonElement>('.capital-card-link')?.focus()
  }, [initialShowNotes])
  return (
    <div ref={card} className="explorer-card" role={capitalSection || showNotes ? 'group' : 'button'} tabIndex={capitalSection || showNotes ? undefined : 0}
      aria-label={t(showNotes ? 'notes.showFront' : 'notes.flip')}
      aria-pressed={capitalSection || showNotes ? undefined : showNotes}
      onClick={event => {
        if (!(event.target as Element).closest('details, .capital-section, .country-notes-flag')) setShowNotes(value => !value)
      }}
      onKeyDown={event => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          setShowNotes(value => !value)
        }
      }}>
      {showNotes ? <CountryNotes country={country} explorer capitalSection={capitalSection} /> : <CardFront country={country} size="lg" expert={expert} />}
      {(capitalSection || showNotes) && <button type="button" className="card-turn-button" aria-label={t(showNotes ? 'notes.showFront' : 'notes.flip')}
        onClick={event => { event.stopPropagation(); setShowNotes(value => !value) }} />}
      <span className="card-turn-hint" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 7a9 9 0 0 0-15-1L3 9m0-5v5h5M4 17a9 9 0 0 0 15 1l2-3m0 5v-5h-5" />
        </svg>
      </span>
    </div>
  )
}
