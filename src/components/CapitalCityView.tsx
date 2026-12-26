import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { capitalForCountry } from '../data/capitals'
import { CapitalReward } from './CapitalReward'

export function CapitalCityView({ country, onClose }: { country: Country; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const backButton = useRef<HTMLButtonElement>(null)
  const capital = capitalForCountry(country.id)
  useEffect(() => { backButton.current?.focus() }, [country.id])
  if (!capital) return null
  const name = capital.name[i18n.resolvedLanguage === 'de' ? 'de' : 'en']
  return <section className="capital-city-view" aria-label={t('capital.viewNamed', { name })}>
    <button ref={backButton} type="button" className="btn btn--ghost" onClick={onClose}>{t('capital.backToCard')}</button>
    <CapitalReward country={country} />
  </section>
}
