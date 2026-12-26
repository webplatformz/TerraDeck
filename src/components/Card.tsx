import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { useContent } from '../i18n/useContent'
import { Compass } from './Compass'
import { CountryShape } from './CountryShape'
import { Flag } from './Flag'
import { StampRow } from './Stamp'
import { RarityBadge } from './RarityBadge'
import { displayedStamps, MASTERY_STAMP_COUNT } from '../domain/mastery'

type ExpertStatus = 'earned' | 'not-earned' | 'unavailable'

export function CardFront({ country, size = 'md', visitor = false, expert }: { country: Country; size?: 'sm' | 'md' | 'lg'; visitor?: boolean; expert?: ExpertStatus }) {
  const { t } = useTranslation()
  const content = useContent()
  const name = content.countryName(country.id)
  return (
    <article className={`card card--front card--${size}${visitor ? ' card--visitor' : ''} rarity--${country.rarity}`} aria-label={visitor ? t('notes.visitor') : t('card.label', { country: name })}>
      <div className="card-inner">
        <header className="card-top">
          <span className="card-continent">{content.continentName(country.continent)} - {country.id.toUpperCase()}</span>
          <RarityBadge rarity={country.rarity} />
        </header>
        <div className="card-window">
          <Flag countryId={country.id} className="card-flag" />
          {!visitor && <CountryShape mapName={country.mapName} />}
        </div>
        <h3 className={`card-name${name.length > 26 ? ' card-name--long' : ''}`}>{name}</h3>
        {size !== 'sm' && (
          <>
            <dl className="card-facts">
              <div>
                <dt>{t('card.capital')}</dt>
                <dd>{content.capital(country.id)}</dd>
              </div>
              <div>
                <dt>{t('card.people')}</dt>
                <dd>{content.formatPopulation(country.population)}</dd>
              </div>
              <div>
                <dt>{t('card.area')}</dt>
                <dd>{content.formatArea(country.areaKm2)}</dd>
              </div>
            </dl>
            <p className="card-fact">{visitor ? t('notes.nextStamp') : content.fact(country.id)}</p>
          </>
        )}
        <footer className="card-stamps">
          <StampRow stamps={visitor ? 1 : MASTERY_STAMP_COUNT} code={country.id} expert={expert} size={size === 'lg' ? 40 : size === 'md' ? 32 : 22} />
        </footer>
      </div>
    </article>
  )
}

interface CardBackProps {
  country?: Country
  stamps?: number
  discovered?: boolean
  size?: 'sm' | 'md' | 'lg'
  expert?: ExpertStatus
}

export function CardBack({ country, stamps = 0, discovered = false, size = 'md', expert }: CardBackProps) {
  const { t } = useTranslation()
  const { countryName } = useContent()
  const known = discovered && country ? countryName(country.id) : null
  return (
    <article className={`card card--back card--${size}${known && country ? ` rarity--${country.rarity}` : ''}`} aria-label={known ? t('card.backLabel', { country: known, stamps: displayedStamps(stamps) + (expert === 'earned' ? 1 : 0), total: MASTERY_STAMP_COUNT + (expert ? 1 : 0) }) : t('card.undiscoveredLabel')}>
      <div className="card-inner">
        {country && (known ? (
          <header className="card-top">
            <span className="card-number">{country.id.toUpperCase()}</span>
            <RarityBadge rarity={country.rarity} />
          </header>
        ) : <span className="card-number">{country.id.toUpperCase()}</span>)}
        {country && discovered && stamps > 0 ? (
          <Flag countryId={country.id} className="card-back-flag" />
        ) : (
          <Compass className="card-back-compass" />
        )}
        <p className="card-back-title">{known ?? t('card.undiscovered')}</p>
        {country && discovered && (
          <div className="card-back-stamps">
            <StampRow stamps={stamps} code={country.id} expert={expert} size={size === 'sm' ? 20 : 28} />
          </div>
        )}
        <p className="card-back-brand">TerraDeck</p>
      </div>
    </article>
  )
}
