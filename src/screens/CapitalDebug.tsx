import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CapitalFinder } from '../components/CapitalFinder'
import { CAPITALS } from '../data/capitals'
import { COUNTRY_BY_ID } from '../data/countries'
import type { CountryId } from '../domain/types'
import { capitalHit, type CapitalPin } from '../domain/capitalDiscovery'
import { useContent } from '../i18n/useContent'

const capitalCountries = CAPITALS.map(capital => {
  const country = COUNTRY_BY_ID[capital.countryId]
  if (!country) throw new Error(`Missing country for capital test: ${capital.countryId}`)
  return { country, capital }
})

export function CapitalDebugPage() {
  const { t, i18n } = useTranslation()
  const { countryName } = useContent()
  const [countryId, setCountryId] = useState<CountryId>('ch')
  const [pin, setPin] = useState<CapitalPin>()
  const [miss, setMiss] = useState<CapitalPin>()
  const [confirmed, setConfirmed] = useState(false)
  const [found, setFound] = useState(false)
  const selected = capitalCountries.find(entry => entry.country.id === countryId)
  if (!selected) throw new Error(`Missing capital test country: ${countryId}`)
  const { country, capital } = selected

  const chooseCountry = (id: CountryId) => {
    setCountryId(id)
    setPin(undefined)
    setMiss(undefined)
    setConfirmed(false)
    setFound(false)
  }

  return <div className="app">
    <main className="app-main screen-in capital-debug">
      <label className="capital-debug-selector">
        <span>{t('capital.debugCountry')}</span>
        <select value={countryId} onChange={event => chooseCountry(event.target.value as CountryId)}>
          {capitalCountries.map(({ country: option, capital: entry }) => (
            <option key={entry.countryId} value={entry.countryId}>
              {countryName(option.id)} · {entry.name[i18n.resolvedLanguage === 'de' ? 'de' : 'en']}
            </option>
          ))}
        </select>
      </label>
      <CapitalFinder key={countryId} country={country} found={found} pin={pin} miss={miss} confirmed={confirmed}
        onSelect={nextPin => { setPin(nextPin); setConfirmed(false) }}
        onConfirm={() => {
          if (!pin || confirmed) return
          setConfirmed(true)
          if (capitalHit(pin, capital.coordinates)) setFound(true)
          else setMiss(pin)
        }} />
    </main>
  </div>
}
