import { useEffect, useState, type ReactElement } from 'react'
import { useApp, type Mode } from './state/store'
import { Home } from './modes/Home'
import { Explore } from './modes/Explore'
import { Lessons } from './modes/Lessons'
import { Practice } from './modes/Practice'
import { Settings } from './modes/Settings'
import { UpdateBanner } from './ui/UpdateBanner'
import { SignInScreen } from './ui/SignInScreen'
import { accountsAvailable, useSyncStatus } from './state/sync'

const ICONS: Record<Mode, ReactElement> = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  explore: <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.5 6.5l-2 5-5 2 2-5z" />,
  lessons: <path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h6z" />,
  practice: <path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1M21 3l-9 9" />,
  settings: <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.5 4a8.5 8.5 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2.2-1.3L15.5 3h-4l-.4 2.4a8 8 0 0 0-2.2 1.3l-2.4-1-2 3.4 2 1.6a8.5 8.5 0 0 0 0 2.6l-2 1.6 2 3.4 2.4-1a8 8 0 0 0 2.2 1.3l.4 2.4h4l.4-2.4a8 8 0 0 0 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3z" />
}
const LABEL: Record<Mode, string> = { home: 'Home', explore: 'Explore', lessons: 'Lessons', practice: 'Practice', settings: 'Settings' }

export function App() {
  const { loaded, load, mode, setMode, warning, readOnly } = useApp()
  const [startLesson, setStartLesson] = useState<string | null>(null)
  const sync = useSyncStatus()
  useEffect(() => {
    load()
  }, [load])
  if (!loaded) return <div className="loading">Loading…</div>
  // Everyone signs in (or creates a free account) before using the app. Builds without accounts set up
  // (local development and the automated tests) open straight away.
  if (accountsAvailable && sync.via !== 'account') return <SignInScreen />

  return (
    <div className="app">
      <nav className="nav">
        {(['home', 'explore', 'lessons', 'practice'] as Mode[]).map((m) => (
          <button key={m} className={mode === m ? 'active' : ''} onClick={() => setMode(m)} data-testid={`nav-${m}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {ICONS[m]}
            </svg>
            {LABEL[m]}
          </button>
        ))}
        <div className="spacer" />
        <button className={mode === 'settings' ? 'active' : ''} onClick={() => setMode('settings')} data-testid="nav-settings">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            {ICONS.settings}
          </svg>
          {LABEL.settings}
        </button>
      </nav>
      <main style={{ position: 'relative', minWidth: 0, height: '100%' }}>
        {(warning || readOnly) && (
          <div className="banner" style={{ position: 'absolute', top: 8, right: 8, zIndex: 50, maxWidth: 480 }}>
            {warning}
          </div>
        )}
        <UpdateBanner />
        {mode === 'home' && (
          <Home
            onStartLesson={(id) => {
              setStartLesson(id)
              setMode('lessons')
            }}
          />
        )}
        {mode === 'explore' && <Explore />}
        {mode === 'lessons' && <Lessons startLessonId={startLesson} onStarted={() => setStartLesson(null)} />}
        {mode === 'practice' && <Practice />}
        {mode === 'settings' && <Settings />}
      </main>
    </div>
  )
}
