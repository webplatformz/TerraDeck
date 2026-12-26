import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { capitalForCountry } from '../data/capitals'
import { capitalEligible, capitalFound, isCapitalDiscovery } from '../domain/capitalDiscovery'
import type { Game } from '../game/useGame'

export function CapitalSection({ country, game, onFind, onView }: { country: Country; game: Game; onFind: () => void; onView: () => void }) {
  const { t, i18n } = useTranslation()
  const capital = capitalForCountry(country.id)
  if (!capital || !capitalEligible(game.state, country.id, game.config.stampsToUnlock)) return null
  const found = capitalFound(game.state, country.id)
  const name = capital.name[i18n.resolvedLanguage === 'de' ? 'de' : 'en']
  return <div className="capital-section">
    {game.state.capitals !== undefined && !isCapitalDiscovery(game.state.capitals) ? <p role="alert">{t('capital.incompatible')}</p>
      : <button type="button" className="capital-card-link" onClick={found ? onView : onFind}>
        <span>{found ? t('capital.viewNamed', { name }) : t('capital.findNamed', { name })}</span>
        <span aria-hidden="true">→</span>
      </button>}
  </div>
}
