import { useCallback, useEffect, useState } from 'react'
import { PlayPage } from './pages/PlayPage'
import { StatsPage } from './pages/StatsPage'

type AppRoute = '/play' | '/stats'

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/stats' || pathname.startsWith('/stats/')) {
    return '/stats'
  }
  return '/play'
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.pathname))

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState(null, '', nextRoute)
    }
    setRoute(nextRoute)
  }, [])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="/play"
          aria-label="Play Yourself home"
          onClick={(event) => {
            event.preventDefault()
            navigate('/play')
          }}
        >
          play<span>yourself</span>
        </a>

        <nav className="topnav" aria-label="Primary navigation">
          <a
            href="/play"
            className={`nav-link${route === '/play' ? ' is-active' : ''}`}
            aria-current={route === '/play' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              navigate('/play')
            }}
          >
            Play
          </a>
          <a
            href="/stats"
            className={`nav-link${route === '/stats' ? ' is-active' : ''}`}
            aria-current={route === '/stats' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              navigate('/stats')
            }}
          >
            Stats
          </a>
        </nav>
      </header>

      {route === '/stats' ? <StatsPage onGoToPlay={() => navigate('/play')} /> : <PlayPage />}
    </main>
  )
}
