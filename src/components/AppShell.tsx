import { routes, routeList, routeAt, type RouteId } from '../config/routes'
import { copy } from '../content/copy'
import { useLayoutEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useActiveUser } from '../state/ActiveUserContext'
import { useSettings } from '../state/SettingsContext'
import { Icon } from './Icon'
import { ToastViewport } from './ToastViewport'

export function AppShell() {
  const { username, selectedVersion, isMockMode } = useActiveUser()
  const { resolvedTheme, updateSettings } = useSettings()

  const location = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const current = routeAt(location.pathname)
  const currentId = Object.entries(routes).find(([, route]) => route.path === location.pathname)?.[0]
  const featureParent = ['facts', 'openings', 'losses', 'blunders', 'past', 'update'].includes(currentId ?? '') ? current?.parent : currentId
  const mainLinks = routeList.filter((route) => route.main)
  const trail = useRef<{ keys: string[]; index: number }>({ keys: [], index: -1 })

  useLayoutEffect(() => {
    let history = trail.current
    if (history.index === -1) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('playyourself.navigation') ?? 'null')
        if (Array.isArray(saved?.keys) && saved.keys.includes(location.key)) history = saved
      } catch { /* Storage may be unavailable. */ }
    }
    const known = history.keys.indexOf(location.key)
    if (known >= 0) history.index = known
    else if (navigationType === 'PUSH') {
      history.keys = [...history.keys.slice(0, history.index + 1), location.key]
      history.index = history.keys.length - 1
    } else if (navigationType === 'REPLACE' && history.index >= 0) {
      history.keys[history.index] = location.key
    } else history = { keys: [location.key], index: 0 }
    trail.current = history
    try { sessionStorage.setItem('playyourself.navigation', JSON.stringify(history)) } catch { /* Optional persistence. */ }
  }, [location.key, navigationType])

  const goBack = () => {
    if (trail.current.index > 0) navigate(-1)
    else navigate(current?.parent ? routes[current.parent as RouteId].path : routes.home.path, { replace: true })
  }
  const ancestors = []
  let parent = current?.parent
  while (parent) {
    const route = routes[parent as RouteId]
    ancestors.unshift(route)
    parent = route.parent
  }

  const toggleTheme = () => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to={routes.home.path} className="brand-link" aria-label={copy.AppShell.playYourselfHome}>
            <Icon name="board" size={20} />
            <span>
              {copy.AppShell.play2}<span className="brand-accent">{copy.AppShell.yourself}</span>
            </span>
          </NavLink>

          <nav className="desktop-nav" aria-label={copy.AppShell.primaryNavigation}>
            {mainLinks.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === routes.home.path}
                className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {isMockMode && (
              <span className="demo-badge" title={copy.AppShell.usingFixtureDataBecauseVITEUSEMOCKS}>
                {copy.AppShell.demoData}</span>
            )}
            {username && (
              <span className="user-pill" title={copy.AppShell.activePlayer(username)}>
                <Icon name="user" size={14} />
                <span>{username}</span>
              </span>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={copy.AppShell.switchToTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              title={copy.AppShell.theme(resolvedTheme)}
            >
              <Icon name={resolvedTheme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {location.pathname !== routes.home.path && (
          <div className="page-navigation">
            <button type="button" className="btn btn-secondary" onClick={goBack}>
              <Icon name="chevron-left" size={16} />{copy.back}
            </button>
            <nav className="breadcrumbs" aria-label={copy.breadcrumbs}>
              {ancestors.map((route) => <Link key={route.path} to={route.path}>{route.label}</Link>)}
              <span aria-current="page">{current?.label ?? copy.NotFoundPage.pageNotFound}</span>
            </nav>
          </div>
        )}
        <Outlet key={location.pathname === routes.play.path ? `${location.pathname}${location.search}.${username}.${selectedVersion}` : location.pathname} context={{ goBack }} />
        <nav className="feature-links" aria-label={copy.features}>
          {routeList.filter((route) => !route.main && route.path !== location.pathname && (route.parent === featureParent || route.path === routes.about.path)).map((route) => (
            <Link key={route.path} to={route.path}>
              {route.label}{route.status === 'placeholder' && <span className="tag">{copy.soon}</span>}
            </Link>
          ))}
        </nav>
      </main>

      <nav className="mobile-bottom-nav" aria-label={copy.AppShell.mobileNavigation}>
        {mainLinks.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === routes.home.path}
            className={({ isActive }) => `mobile-nav-link${isActive ? ' is-active' : ''}`}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <ToastViewport />
    </div>
  )
}
