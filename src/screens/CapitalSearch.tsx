import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { capitalFound, capitalRemaining, capitalResetAt, isCapitalDiscovery, type CapitalPin } from '../domain/capitalDiscovery'
import type { Game } from '../game/useGame'
import { CapitalFinder } from '../components/CapitalFinder'

export function CapitalSearch({ country, game, onClose, backLabel }: { country: Country; game: Game; onClose: () => void; backLabel?: string }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const data = isCapitalDiscovery(game.state.capitals) ? game.state.capitals : undefined
  const blocked = game.state.capitals !== undefined && !data
  const found = capitalFound(game.state, country.id)
  const search = data?.searches[country.id]
  const remaining = capitalRemaining(game.state, game.now)
  const action = async (pin?: CapitalPin) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      if (pin) await game.placeCapital(country.id, pin)
      else await game.confirmCapital(country.id, data?.revision ?? 0)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return <>
    {game.singleTabOnly && <p role="alert">{t('capital.locksRequired')}</p>}
    <CapitalFinder country={country} found={found} pin={search?.pin} miss={search?.lastMiss}
      confirmed={!!search?.confirmed} remaining={remaining} resetAt={capitalResetAt(game.state, game.now)} disabled={busy || game.singleTabOnly}
      blocked={blocked} error={game.capitalError}
      onSelect={pin => void action(pin)} onConfirm={() => void action()} onClose={onClose} backLabel={backLabel} />
  </>
}
