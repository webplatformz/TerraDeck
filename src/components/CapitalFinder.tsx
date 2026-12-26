import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { capitalForCountry } from '../data/capitals'
import { CAPITAL_DAILY_ATTEMPTS, type CapitalPin } from '../domain/capitalDiscovery'
import { LazyCapitalMap } from './LazyCapitalMap'
import { CapitalReward } from './CapitalReward'

export function CapitalFinder({ country, found, pin, miss, confirmed, remaining, resetAt, disabled = false,
  blocked = false, error = false, onSelect, onConfirm, onClose, backLabel }:
  { country: Country; found: boolean; pin?: CapitalPin; miss?: CapitalPin; confirmed: boolean;
    disabled?: boolean; blocked?: boolean; error?: boolean;
    onSelect: (pin: CapitalPin) => void; onConfirm: () => void; onClose?: () => void; backLabel?: string } &
    ({ remaining?: undefined; resetAt?: undefined } | { remaining: number; resetAt: number })) {
  const { t, i18n } = useTranslation()
  const heading = useRef<HTMLHeadingElement>(null)
  const capital = capitalForCountry(country.id)
  useEffect(() => { heading.current?.focus() }, [country.id, found])
  if (!capital) return null
  const refill = remaining === 0 && resetAt !== undefined
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'medium', timeZone: 'UTC' }).format(resetAt)
    : undefined

  return <section className="capital-search" aria-label={t('capital.find')}>
    {onClose && <button type="button" className="btn btn--ghost" onClick={onClose}>{backLabel ?? t('capital.backToCard')}</button>}
    <div className="capital-search-heading">
      <h2 ref={heading} tabIndex={-1}>{found ? t('capital.found') : t('capital.findNamed', { name: capital.name[i18n.resolvedLanguage === 'de' ? 'de' : 'en'] })}</h2>
      {!blocked && !found && remaining !== undefined && (
        <span className={`capital-attempts${refill ? ' capital-attempts--empty' : ''}`} role="status"
          aria-label={refill ? `${t('capital.compactAttempts', { count: remaining, total: CAPITAL_DAILY_ATTEMPTS })}. ${t('capital.refillAt', { date: refill })}` : undefined}>
          {t('capital.compactAttempts', { count: remaining, total: CAPITAL_DAILY_ATTEMPTS })}
        </span>
      )}
    </div>
    {blocked ? <p role="alert">{t('capital.incompatible')}</p> : <>
      <LazyCapitalMap country={country} pin={pin} miss={found ? undefined : miss} target={capital.coordinates}
        revealTarget={found} pinTone={found ? 'correct' : confirmed ? 'wrong' : 'neutral'}
        onSelect={onSelect} disabled={disabled || found} />
      {found ? <CapitalReward country={country} showMap={false} /> : <>
        <button type="button" className={`btn btn--primary capital-confirm${refill ? ' capital-confirm--refill' : ''}`}
          disabled={disabled || !pin || confirmed || remaining === 0}
          onClick={onConfirm}>
          {refill ? <><span aria-hidden="true">↻</span> {t('capital.refillAt', { date: refill })}</> : t('capital.confirm')}
        </button>
      </>}
    </>}
    {error && <p role="alert">{t('capital.saveError')}</p>}
  </section>
}
