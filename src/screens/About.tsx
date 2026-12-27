import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Game } from '../game/useGame'
import type { HelpSection } from '../game/navigation'
import { COUNTRIES } from '../data/countries'
import { EXCLUDED_COUNTRIES } from '../data/excludedCountries'
import { PROJECT, SOURCE_LINKS } from '../data/project'
import { LanguageSelect } from '../components/LanguageSelect'
import { BackupControls } from '../components/BackupControls'
import { HelpLink } from '../components/InfoFooter'
import { isDemo } from '../game/useGame'
import { QRCodeSVG } from 'qrcode.react'

function Entry({ id, title, children }: { id: HelpSection; title: string; children: ReactNode }) {
  return (
    <details id={`help-${id}`} className="help-entry panel" open={id === 'play'}>
      <summary><h3>{title}</h3><span aria-hidden="true">+</span></summary>
      <div className="help-answer">{children}</div>
    </details>
  )
}

export function About({ game }: { game: Game }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage === 'de' ? 'de' : 'en'
  const excludedCountries = [...EXCLUDED_COUNTRIES].sort((a, b) => a[language].name.localeCompare(b[language].name, language))
  const page = useRef<HTMLDivElement>(null)
  const { cooldownMs, maxPacks } = game.config
  const collected = COUNTRIES.filter(country => (game.state.progress[country.id]?.stamps ?? 0) >= game.config.stampsToUnlock).length
  const cooldown = cooldownMs < 60000 ? t('about.seconds', { count: cooldownMs / 1000 }) : t('about.minutes', { count: Math.round(cooldownMs / 60000) })

  useEffect(() => {
    if (!game.helpSection) return
    const entry = page.current?.querySelector<HTMLDetailsElement>(`#help-${game.helpSection}`)
    if (!entry) return
    entry.open = true
    const frame = requestAnimationFrame(() => {
      entry.querySelector('summary')?.focus({ preventScroll: true })
      entry.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [game.helpSection])

  const textEntry = (id: HelpSection, title: string, body: string) => <Entry key={id} id={id} title={title}><p>{body}</p></Entry>

  return (
    <div className="about help-page" ref={page}>
      <header className="page-header">
        <p className="eyebrow">TerraDeck</p>
        <div className="settings-title-row">
          <h1>{t('settings.title')}</h1>
          <p className="settings-title-intro">{t('settings.intro')}</p>
          <div className="help-share">
            <a href={PROJECT.publicUrl} aria-label={t('help.share.qrLabel')} title={t('help.share.body')}>
              <QRCodeSVG
                className="help-share-qr"
                value={PROJECT.publicUrl}
                size={96}
                level="H"
                marginSize={4}
                fgColor="#081428"
                bgColor="#ffffff"
                title={t('help.share.qrLabel')}
                imageSettings={{
                  src: `${import.meta.env.BASE_URL}favicon.svg`,
                  height: 16,
                  width: 16,
                  excavate: true,
                }}
              />
            </a>
            <span>Like it? Share it!</span>
          </div>
        </div>
      </header>
      {game.state.activeChallenge && <button type="button" className="btn btn--ghost" onClick={game.goToExpedition}>{t('home.resumeExpedition')}</button>}
      <section className="settings-options" aria-label={t('settings.title')}>
        <div className="settings-language panel">
          <div>
            <h2>{t('common.language')}</h2>
            <p>{t('settings.languageHint')}</p>
          </div>
          <LanguageSelect />
        </div>
        {!isDemo() && <BackupControls storageUnavailable={game.storageUnavailable} currentCollected={collected} stampsToUnlock={game.config.stampsToUnlock} />}
      </section>
      <section className="help-introduction" aria-labelledby="help-title">
        <h2 id="help-title">{t('help.title')}</h2>
        <p className="help-title-intro">{t('help.intro')}</p>
      </section>
      <section className="help-group" aria-labelledby="help-playing">
        <h2 id="help-playing">{t('help.playing')}</h2>
        <Entry id="play" title={t('help.play.title')}>
          <p>{t('help.play.body')}</p>
          <h4>{t('tour.title')}</h4>
          <p>{t('tour.rules')}</p>
          <p>{t('tour.distance')}</p>
          <p>{t('tour.expired')}</p>
        </Entry>
        <Entry id="training" title={t('help.training.title')}>
          <p>{t('help.training.play')}</p>
          <p>{t('help.training.knowledge')}</p>
          <p>{t('help.training.saving')}</p>
        </Entry>
        {textEntry('packs', t('help.packs.title'), t('help.packs.body', { cooldown, max: maxPacks }))}
        {textEntry('map', t('help.map.title'), t('help.map.body'))}
        <Entry id="saving" title={t('help.saving.title')}>
          <p>{t('help.saving.body')}</p>
          <HelpLink section="privacy">{t('help.privacy.title')}</HelpLink>
        </Entry>
        {textEntry('rarity', t('help.rarity.title'), t('help.rarity.body'))}
      </section>
      <section className="help-group" aria-labelledby="help-places">
        <h2 id="help-places">{t('help.places')}</h2>
        <Entry id="roster" title={t('help.roster.title')}>
          <p>{t('help.roster.body', { count: COUNTRIES.length })}</p>
          <p id="help-roster-excluded">{t('help.roster.excluded')}</p>
          <ul aria-labelledby="help-roster-excluded">
            {excludedCountries.map(country => (
              <li key={country.id}>
                <a href={country[language].wikipediaUrl} hrefLang={language} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                  {country[language].name}
                </a>
              </li>
            ))}
          </ul>
          <p className="help-aside">{t('help.roster.wink')}</p>
        </Entry>
        {textEntry('capital', t('help.capital.title'), t('help.capital.body'))}
        {textEntry('territories', t('help.territories.title'), t('help.territories.body'))}
        {textEntry('continents', t('help.continents.title'), t('about.continentRule'))}
        {textEntry('accuracy', t('help.accuracy.title'), t('help.accuracy.body'))}
      </section>
      <section className="help-group" aria-labelledby="help-information">
        <h2 id="help-information">{t('help.information')}</h2>
        <Entry id="project" title={t('help.project.title')}>
          <p>{t('notice.project')}</p>
          <p>{t('help.project.inspiration')}</p>
          <a href={PROJECT.inspirationUrl}>{t('help.project.credit')}</a>
        </Entry>
        <Entry id="report" title={t('help.report.title')}>
          <p>{t('help.report.body')}</p>
          <a href={PROJECT.issuesUrl}>{t('help.report.link')}</a>
          <p className="help-aside">{t('help.report.public')}</p>
        </Entry>
        <Entry id="privacy" title={t('help.privacy.title')}>
          <p>{t('help.privacy.local')}</p>
          <p>{t('help.privacy.hosting')}</p>
          <a href={PROJECT.hostingPrivacyUrl}>{t('help.privacy.hostLink')}</a>
          <p>{t('help.privacy.retention')}</p>
          <p>{t('help.privacy.external')}</p>
          <p>{t('help.privacy.clear')}</p>
          <p>{t('help.privacy.rights')}</p>
          <HelpLink section="impressum">{t('help.impressum.title')}</HelpLink>
        </Entry>
        <Entry id="sources" title={t('help.sources.title')}>
          <p>{t('help.sources.body')}</p>
          <ul>{SOURCE_LINKS.map(source => <li key={source.id}><a href={source.url}>{t(`help.sources.${source.id}`)}</a></li>)}</ul>
          <p><a href={`${import.meta.env.BASE_URL}third-party-notices.txt`}>{t('help.sources.licences')}</a></p>
          <p><a href={`${import.meta.env.BASE_URL}third-party-sources.tar`} download>{t('help.sources.sourceDownload')}</a></p>
          <p>{t('help.sources.editorial')}</p>
        </Entry>
        <Entry id="impressum" title={t('help.impressum.title')}>
          <p>{t('help.impressum.by', { name: PROJECT.creator })}</p>
          <HelpLink section="report">{t('help.report.link')}</HelpLink>
        </Entry>
      </section>
    </div>
  )
}
