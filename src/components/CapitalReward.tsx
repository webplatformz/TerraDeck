import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { capitalForCountry, type CapitalContent } from '../data/capitals'
import { useContent } from '../i18n/useContent'
import { LazyCapitalMap } from './LazyCapitalMap'
import { FullscreenDialog } from './FullscreenDialog'
import { Stamp } from './Stamp'
import { EXPERT_STAGE } from '../domain/mastery'

function CapitalPhotoDialog({ capital, onClose }: { capital: CapitalContent; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'de' ? 'de' : 'en'

  return <FullscreenDialog className="capital-photo-dialog" label={t('capital.photoDialog', { name: capital.name[locale] })} onClose={onClose}>
      <button type="button" className="capital-photo-close" onClick={onClose} autoFocus aria-label={t('common.close')}>×</button>
      <figure>
        <img src={`${import.meta.env.BASE_URL}${capital.photo.replace(/^\//, '')}`} alt={capital.photoAlt[locale]} />
        <figcaption className="capital-photo-caption">{capital.photoCaption[locale]}</figcaption>
        <details className="capital-photo-credit">
          <summary>{t('capital.photoDetails')}</summary>
          <span>{capital.attribution} </span>
          <a href={capital.source} target="_blank" rel="noreferrer">{t('capital.photoSource')}</a>
          {' · '}<a href={capital.licenceUrl} target="_blank" rel="noreferrer">{capital.licence}</a>
        </details>
      </figure>
  </FullscreenDialog>
}

export function CapitalReward({ country, showMap = true }: { country: Country; showMap?: boolean }) {
  const [photoOpen, setPhotoOpen] = useState(false)
  const { t, i18n } = useTranslation()
  const { countryName, formatPopulation } = useContent()
  const capital = capitalForCountry(country.id)
  const locale = i18n.resolvedLanguage === 'de' ? 'de' : 'en'
  const coordinateFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (!capital) return null
  return <section className="capital-reward" aria-label={t('capital.found')}>
    <div className="capital-postcard">
      <div className="capital-postcard-heading">
        <div>
          <p className="capital-postcard-eyebrow">{t('capital.cityProfile')}</p>
          <h3>{capital.name[locale]}</h3>
          <p className="capital-postcard-country">{countryName(country.id)}</p>
        </div>
        <span className="stamp-stage is-earned" role="img" aria-label={t('stamp.stageLabel', { stage: t('stamp.expert'), status: t('stamp.earned') })}>
          <Stamp stage={EXPERT_STAGE} filled code={country.id} size={44} />
          <span className="stamp-stage-name" aria-hidden="true">{t('stamp.expert')}</span>
        </span>
      </div>
      <figure className="capital-photo">
        <button type="button" className="capital-photo-button" onClick={() => setPhotoOpen(true)}
          aria-label={t('capital.enlargePhoto', { name: capital.name[locale] })}>
          <img src={`${import.meta.env.BASE_URL}${capital.photo.replace(/^\//, '')}`} alt={capital.photoAlt[locale]} loading="lazy" />
          <span className="capital-photo-expand" aria-hidden="true">⤢</span>
        </button>
        <figcaption className="capital-photo-caption">{capital.photoCaption[locale]}</figcaption>
      </figure>
      <dl className="capital-city-stats">
        <div>
          <dt>{t('capital.cityPopulation')}</dt>
          <dd>≈ {formatPopulation(capital.population.value)}</dd>
          <small>{capital.population.year}</small>
        </div>
        <div>
          <dt>{t('capital.coordinates')}</dt>
          <dd>{coordinateFormat.format(Math.abs(capital.coordinates[1]))}° {t(capital.coordinates[1] < 0 ? 'capital.south' : 'capital.north')}<br />
            {coordinateFormat.format(Math.abs(capital.coordinates[0]))}° {t(capital.coordinates[0] < 0 ? 'capital.west' : 'capital.east')}</dd>
          <a className="capital-map-link"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${capital.coordinates[1]},${capital.coordinates[0]}`)}`}
            target="_blank" rel="noopener noreferrer"
            aria-label={t('capital.googleMapsExternal', { name: capital.name[locale] })}>
            {t('capital.googleMaps')} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </dl>
      <div className="capital-city-notes">
        {capital.facts[locale].map(fact => <p key={fact}>{fact}</p>)}
      </div>
    </div>
    {showMap && <LazyCapitalMap country={country} pin={[...capital.coordinates]} locator pinTone="correct" />}
    {photoOpen && <CapitalPhotoDialog capital={capital} onClose={() => setPhotoOpen(false)} />}
  </section>
}
