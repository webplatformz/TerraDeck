import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { InfoFooter } from './components/InfoFooter'
import { ProjectNotice } from './components/ProjectNotice'
import { TabBar } from './components/TabBar'
import { useGame } from './game/useGame'
import { About } from './screens/About'
import { Collection } from './screens/Collection'
import { Expedition } from './screens/Expedition'
import { Home } from './screens/Home'
import { noticeStore } from './persistence/noticeStore'
import { Achievements } from './screens/Achievements'
import { AchievementNotification } from './components/AchievementNotification'
import { RosterNotice } from './components/RosterNotice'
import { DailyTour } from './screens/DailyTour'
import { ReleaseNotes } from './screens/ReleaseNotes'
import { ContinentTrainingScreen } from './screens/ContinentTraining'
import { useContinentTraining } from './game/useContinentTraining'
import { CapitalDebugPage } from './screens/CapitalDebug'
import { CapitalCountries } from './screens/CapitalCountries'

export function App() {
  if (/(?:^|\/)debug\/capital\/?$/.test(window.location.pathname)) return <CapitalDebugPage />
  return <MainApp />
}

function MainApp() {
  const game = useGame()
  const training = useContinentTraining()
  const { t } = useTranslation()
  const [noticeDismissed, setNoticeDismissed] = useState(() => noticeStore.acknowledged())
  const [noticeSessionOnly, setNoticeSessionOnly] = useState(false)
  const { screen } = game

  if (!game.loaded) return <div className="app" aria-busy={!game.storageError}>{game.storageError && <p role="alert">{t(game.unsupportedSave ? 'achievements.unsupportedSave' : 'achievements.storageError')}</p>}</div>

  return (
    <div className={`app${screen === 'expedition' || screen === 'daily' || screen === 'training' ? ' app--full' : ''}`}>
      {noticeSessionOnly && <p className="notice-storage-hint" role="status">{t('notice.sessionOnly')}</p>}
      {game.storageError && <p className="notice-storage-hint" role="alert">{t(game.unsupportedSave ? 'achievements.unsupportedSave' : 'achievements.storageError')}</p>}
      {game.singleTabOnly && <p className="notice-storage-hint" role="status">{t('achievements.singleTab')}</p>}
      <RosterNotice game={game} />
      {game.state.dailyTours?.recoveryNotice && !game.state.dailyTours.blocked && (
        <div className="notice-storage-hint" role="status">
          <p>{t(game.state.dailyTours.recoveryNotice === 'reset' ? 'tour.recoveryReset' : 'tour.recoveryRestored')}</p>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => void game.acknowledgeTourRecovery()}>{t('tour.recoveryDismiss')}</button>
        </div>
      )}
      {screen === 'daily' ? (
        <DailyTour game={game} />
      ) : screen === 'training' ? (
        <ContinentTrainingScreen game={game} training={training} />
      ) : screen === 'capital' ? (
        <main className="app-main screen-in"><CapitalCountries game={game} /><InfoFooter /></main>
      ) : screen === 'expedition' ? (
        <Expedition game={game} />
      ) : (
        <>
          <TabBar active={screen} onNavigate={game.navigate} />
          <main key={screen} className="app-main screen-in">
            {screen === 'home' && <Home game={game} training={training} />}
            {screen === 'collection' && <Collection game={game} />}
            {screen === 'achievements' && <Achievements game={game} />}
            {screen === 'about' && <About game={game} />}
            {screen === 'releases' && <ReleaseNotes game={game} />}
            <InfoFooter />
          </main>
        </>
      )}
      <AchievementNotification game={game} enabled={noticeDismissed && !game.state.rosterNotice && screen !== 'daily'} />
      {!noticeDismissed && screen !== 'about' && (
        <ProjectNotice onDismiss={() => setNoticeDismissed(true)} onAcknowledge={() => {
          setNoticeSessionOnly(!noticeStore.acknowledge())
          setNoticeDismissed(true)
        }} />
      )}
    </div>
  )
}
