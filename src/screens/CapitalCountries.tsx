import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AtlasBack } from '../components/AtlasBack'
import { Flag } from '../components/Flag'
import { CAPITALS } from '../data/capitals'
import { COUNTRY_BY_ID } from '../data/countries'
import { capitalEligible, capitalFound, capitalRemaining, capitalResetAt, isCapitalDiscovery } from '../domain/capitalDiscovery'
import type { Game } from '../game/useGame'
import { useContent } from '../i18n/useContent'
import { CapitalSearch } from './CapitalSearch'
import { formatCountdown } from './Home'

export function CapitalCountries({ game }: { game: Game }) {
  const { t, i18n } = useTranslation()
  const { countryName } = useContent()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const invalid = game.state.capitals !== undefined && !isCapitalDiscovery(game.state.capitals)
  const remaining = capitalRemaining(game.state, game.now)
  const countries = CAPITALS.flatMap(({ countryId }) => {
    const country = COUNTRY_BY_ID[countryId]
    return country && capitalEligible(game.state, country.id, game.config.stampsToUnlock) && !capitalFound(game.state, country.id) ? [country] : []
  })
    .sort((a, b) => countryName(a.id).localeCompare(countryName(b.id), i18n.resolvedLanguage))
  const selected = selectedId ? COUNTRY_BY_ID[selectedId] : undefined
  const canSearch = !invalid && !game.singleTabOnly && remaining > 0

  return <div className="capital-countries">
    <header className="screen-bar">
      <AtlasBack onClick={() => game.navigate('home')} />
      <h1 className="screen-bar-title">{t('capital.homeTitle')}</h1>
    </header>
    {selected && capitalEligible(game.state, selected.id, game.config.stampsToUnlock) ? (
      <CapitalSearch country={selected} game={game} onClose={() => setSelectedId(null)} backLabel={t('capital.backToCountries')} />
    ) : (
      <section aria-labelledby="capital-countries-title">
        <h2 id="capital-countries-title">{t('capital.homeChoose')}</h2>
        {invalid ? <p role="alert">{t('capital.incompatible')}</p>
          : game.singleTabOnly ? <p role="alert">{t('capital.locksRequired')}</p>
            : remaining === 0 ? <p>{t('capital.resetIn', { time: formatCountdown(capitalResetAt(game.state, game.now) - game.now) })}</p>
              : countries.length === 0 ? <p>{t('capital.homeNoCountries')}</p> : null}
        <div className="capital-country-list">
          {!invalid && countries.map(country => (
            <button type="button" key={country.id} className="capital-country panel interactive-tile"
              disabled={!canSearch} onClick={() => setSelectedId(country.id)}>
              <Flag countryId={country.id} />
              <span>{countryName(country.id)}</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>
    )}
  </div>
}
