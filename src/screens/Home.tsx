import { Trans, useTranslation } from 'react-i18next'
import { useState } from 'react'
import { LanguageSelect } from '../components/LanguageSelect'
import { PackArt } from '../components/PackArt'
import { COUNTRIES } from '../data/countries'
import { CAPITALS } from '../data/capitals'
import { useContent } from '../i18n/useContent'
import { ACHIEVEMENT_IDS } from '../domain/achievements'
import type { Game } from '../game/useGame'
import { DailyTourPanel } from '../components/DailyTourPanel'
import type { ContinentTraining } from '../game/useContinentTraining'
import { continentTrainingCountryIds } from '../domain/continentTraining'
import { CAPITAL_DAILY_ATTEMPTS, capitalEligible, capitalFound, capitalRemaining, capitalResetAt, isCapitalDiscovery } from '../domain/capitalDiscovery'

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(h ? 2 : 1, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export function Home({ game, training }: { game: Game; training: ContinentTraining }) {
  const { state, now, config } = game
  const { t } = useTranslation()
  const { countryName, continentName } = useContent()
  const [debugCode, setDebugCode] = useState('')
  const [debugInvalid, setDebugInvalid] = useState(false)
  const collected = COUNTRIES.filter((c) => (state.progress[c.id]?.stamps ?? 0) >= config.stampsToUnlock).length
  const stamps = COUNTRIES.reduce((sum, c) => sum + Math.min(config.stampsToUnlock, state.progress[c.id]?.stamps ?? 0), 0)
  const totalStamps = COUNTRIES.length * config.stampsToUnlock
  const achievementsEarned = ACHIEVEMENT_IDS.filter(id => state.achievements?.earned[id]).length
  const complete = collected === COUNTRIES.length
  const active = state.activeChallenge
  const full = state.packs >= config.maxPacks
  const canOpen = !!active || ((!complete || (game.debug && !!state.debugCountryId)) && state.packs > 0)
  const trainingTotal = training.session ? continentTrainingCountryIds(training.session.continent).length : 0
  const trainingPlaced = training.session?.placedIds.length ?? 0
  const capitalDataInvalid = state.capitals !== undefined && !isCapitalDiscovery(state.capitals)
  const capitalAttempts = capitalRemaining(state, now)
  const hasCapitalToFind = CAPITALS.some(({ countryId }) =>
    capitalEligible(state, countryId, config.stampsToUnlock) && !capitalFound(state, countryId))

  return (
    <div className="home">
      <header className="home-header">
        <LanguageSelect className="home-lang" />
        <p className="eyebrow">{t('home.eyebrow')}</p>
        <h1 className="wordmark">TerraDeck</h1>
      </header>

      <section className="home-pack" aria-label={t('home.packs')}>
        <button type="button" className="pack-stack" onClick={game.goToExpedition} disabled={!canOpen} aria-label={active ? t('home.resumeExpedition') : t('home.openPack')}>
          {Array.from({ length: Math.max(0, Math.min(state.packs - 1, 4)) }, (_, i) => (
            <span key={i} className="pack-ghost" style={{ ['--i' as string]: i + 1 }} />
          ))}
          <PackArt className={state.packs === 0 && !active ? 'is-empty' : ''} />
          <span className="pack-count">
            <strong>{state.packs}</strong>/{config.maxPacks}
          </span>
        </button>

        <div className="home-timer" aria-live="polite">
          {complete ? (
            <span>{t('home.complete')}</span>
          ) : full ? (
            <span>{t('home.stackFull')}</span>
          ) : (
            <span>
              <Trans i18nKey="home.nextPackIn" values={{ time: formatCountdown((state.refillAt ?? now) - now) }} components={{ timer: <strong className="mono" /> }} />
            </span>
          )}
        </div>

        <button type="button" className="btn btn--primary btn--wide" onClick={game.goToExpedition} disabled={!canOpen}>
          {active ? t('home.resume', { country: countryName(active.countryId) }) : state.packs > 0 ? t('home.rip') : t('home.noPacks')}
        </button>
        {game.debug && (
          <div className="debug-pack-controls">
            <form className="debug-pack-form" onSubmit={event => {
              event.preventDefault()
              const code = debugCode.trim().toLowerCase()
              if (code && !COUNTRIES.some(country => country.id === code)) {
                setDebugInvalid(true)
                return
              }
              setDebugInvalid(false)
              void game.addDebugPack(code)
            }}>
              <input aria-label={t('home.debugCountryCode')} aria-invalid={debugInvalid} aria-describedby={debugInvalid ? 'debug-code-error' : undefined}
                placeholder="CH" maxLength={2} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                value={debugCode} onChange={event => { setDebugCode(event.target.value); setDebugInvalid(false) }} />
              <button type="submit" className="btn btn--ghost btn--small">{t('home.debugAddPack')}</button>
            </form>
            {debugInvalid && <p id="debug-code-error" role="alert">{t('home.debugInvalidCode')}</p>}
            {state.debugCountryId && <p role="status">{t('home.debugQueued', { country: countryName(state.debugCountryId) })}</p>}
          </div>
        )}
        {game.debug && (
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => window.confirm(t('home.confirmReset')) && game.resetProgress()}
          >
            {t('home.debugReset')}
          </button>
        )}
      </section>

      <button
        type="button"
        className="training-home panel interactive-tile"
        onClick={game.goToTraining}
        disabled={!training.ready || training.error === 'training.storageError'}
        aria-label={training.session
          ? `${t('training.homeTitleActive', { continent: continentName(training.session.continent) })}, ${trainingPlaced} / ${trainingTotal} ${t('training.homeCountries')}`
          : undefined}
      >
        <div className="progress-head training-home-heading">
          <span className="training-home-title">
            <h2>{training.session
              ? t('training.homeTitleActive', { continent: continentName(training.session.continent) })
              : t('training.title')}</h2>
          </span>
          {training.session && (
            <span className="progress-count training-home-count">
              <Trans
                i18nKey="training.homeCount"
                values={{ placed: trainingPlaced, total: trainingTotal }}
                components={{ strong: <strong /> }}
              />
            </span>
          )}
        </div>
        {training.error ? (
          <span className="training-home-message" role="alert">{t(training.error)}</span>
        ) : (
          <>
            {training.session ? (
              <>
                <span
                  className="progress-bar"
                  role="progressbar"
                  aria-label={t('training.continentProgress')}
                  aria-valuemin={0}
                  aria-valuemax={trainingTotal}
                  aria-valuenow={trainingPlaced}
                >
                  <span style={{ width: `${trainingTotal ? (trainingPlaced / trainingTotal) * 100 : 0}%` }} />
                </span>
                <span className="progress-sub training-home-hint">{t('training.homeContinueHint')}</span>
              </>
            ) : (
              <>
                <span className="training-home-teaser">{t('training.homeTeaser')}</span>
                <span className="progress-sub training-home-hint">{t('training.homeStartHint')}</span>
              </>
            )}
          </>
        )}
      </button>

      <DailyTourPanel game={game} />

      <section className="capital-home panel" aria-labelledby="capital-home-title">
        <div className="capital-home-main">
          <span className="capital-home-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M9 27V5m1 1h13l-3 5 3 5H10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9" cy="27" r="2" fill="currentColor" />
            </svg>
          </span>
          <div className="capital-home-copy">
            <h2 id="capital-home-title">{t('capital.homeTitle')}</h2>
            <p>{t('capital.homeTeaser')}</p>
          </div>
          {!capitalDataInvalid && (
            <div className="capital-home-counter" aria-label={t('capital.attempts', { count: capitalAttempts, total: CAPITAL_DAILY_ATTEMPTS })}>
              <span className="capital-home-count mono"><strong>{capitalAttempts}</strong> / {CAPITAL_DAILY_ATTEMPTS}</span>
              <span>{t('capital.homeAttempts')}</span>
            </div>
          )}
        </div>
        {capitalDataInvalid ? (
          <p className="capital-home-status" role="alert">{t('capital.incompatible')}</p>
        ) : game.singleTabOnly ? (
          <p className="capital-home-status" role="alert">{t('capital.locksRequired')}</p>
        ) : capitalAttempts === 0 ? (
          <p className="capital-home-status">{t('capital.resetIn', { time: formatCountdown(capitalResetAt(state, now) - now) })}</p>
        ) : !hasCapitalToFind ? (
          <p className="capital-home-status">{t('capital.homeNoCountries')}</p>
        ) : null}
        <button type="button" className="btn btn--ghost btn--small capital-home-action"
          disabled={capitalDataInvalid || game.singleTabOnly || capitalAttempts === 0 || !hasCapitalToFind}
          onClick={game.goToCapital}>
          {t('capital.homeChoose')}
          <span aria-hidden="true">→</span>
        </button>
        {game.debug && <button type="button" className="btn btn--ghost btn--small capital-debug-refill"
          disabled={capitalDataInvalid || game.singleTabOnly || capitalAttempts === CAPITAL_DAILY_ATTEMPTS}
          onClick={() => void game.refillDebugCapital()}>
          {t('capital.debugRefill')}
        </button>}
        {game.debug && game.capitalError && <p className="capital-home-status" role="alert">{t('capital.saveError')}</p>}
      </section>

      <button
        type="button"
        className="home-progress panel interactive-tile"
        aria-label={`${t('home.progressTitle')}, ${collected} / ${COUNTRIES.length} cards. ${t('home.collectionTitle')}`}
        onClick={() => game.navigate('collection')}
      >
        <div className="progress-head">
          <h2>{t('home.progressTitle')}</h2>
          <span className="progress-count">
            <Trans i18nKey="home.cardsCount" values={{ collected, total: COUNTRIES.length }} components={{ strong: <strong /> }} />
          </span>
        </div>
        <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={totalStamps} aria-valuenow={stamps}>
          <span style={{ width: `${(stamps / totalStamps) * 100}%` }} />
        </div>
        <p className="progress-sub">{t('home.stampsEarned', { stamps, total: totalStamps })}</p>
      </button>

      <nav className="home-links" aria-label={t('home.more')}>
        <button type="button" className="link-tile link-achievements panel interactive-tile" onClick={() => game.navigate('achievements')}>
          <span className="link-title">{t('nav.achievements')}</span>
          <span className="home-achievement-count mono" aria-label={t('achievements.total', { count: achievementsEarned, total: ACHIEVEMENT_IDS.length })}>
            {achievementsEarned} / {ACHIEVEMENT_IDS.length}
          </span>
          <span className="link-sub">{t('home.achievementsSub')}</span>
        </button>
        <button type="button" className="link-tile link-about panel interactive-tile" onClick={() => game.navigate('about')}>
          <span className="link-title">{t('home.aboutTitle')}</span>
          <span className="link-sub">{t('home.aboutSub')}</span>
        </button>
      </nav>
    </div>
  )
}
