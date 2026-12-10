import { routes, routeAt, type RouteId } from '../config/routes'
import { copy } from '../content/copy'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom'
import { useActiveUser } from '../state/ActiveUserContext'
import { ImportProvider, useImport } from '../state/ImportContext'
import { useSettings } from '../state/SettingsContext'
import { DialogNavigation } from './ConfirmDialog'
import { Icon } from './Icon'
import { ToastViewport } from './ToastViewport'

export function AppShell() {
  return (
    <ImportProvider>
      <Shell />
    </ImportProvider>
  )
}

function Shell() {
  const { username, isMockMode } = useActiveUser()
  const { imported } = useImport()
  const { settings, updateSettings } = useSettings()
  const location = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const current = routeAt(location.pathname)
  const [moreOpen, setMoreOpen] = useState(false)
  const mainLinks = [routes.play, routes.stats, routes.versions]
  const trail = useRef<{ keys: string[]; index: number; screens?: Record<string, string> }>({
    keys: [],
    index: -1,
    screens: {},
  })

  useLayoutEffect(() => {
    let history = trail.current
    if (history.index === -1) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('playyourself.navigation') ?? 'null')
        if (Array.isArray(saved?.keys) && saved.keys.includes(location.key)) history = saved
      } catch {
        /* Storage may be unavailable. */
      }
    }
    const known = history.keys.indexOf(location.key)
    if (known >= 0) history.index = known
    else if (navigationType === 'PUSH') {
      history.keys = [...history.keys.slice(0, history.index + 1), location.key]
      history.index = history.keys.length - 1
    } else if (navigationType === 'REPLACE' && history.index >= 0) {
      history.keys[history.index] = location.key
    } else history = { keys: [location.key], index: 0 }
    history.screens ??= {}
    history.screens[location.key] = location.pathname + location.search + location.hash
    trail.current = history
    try {
      sessionStorage.setItem('playyourself.navigation', JSON.stringify(history))
    } catch {
      /* Optional persistence. */
    }
  }, [location.key, location.pathname, location.search, location.hash, navigationType])

  const goBack = () => {
    let previous = trail.current.index - 1
    const screen = location.pathname + location.search + location.hash
    while (previous >= 0 && trail.current.screens?.[trail.current.keys[previous]] === screen)
      previous--
    if (previous >= 0) navigate(previous - trail.current.index)
    else
      navigate(current?.parent ? routes[current.parent as RouteId].path : routes.home.path, {
        replace: true,
      })
  }
  const previousPath = useRef(location.pathname)
  useEffect(() => {
    if (previousPath.current !== location.pathname)
      document.getElementById('main-content')?.focus({ preventScroll: true })
    previousPath.current = location.pathname
  }, [location.pathname])
  const ancestors = []
  let parent = current?.parent
  while (parent) {
    const route = routes[parent as RouteId]
    ancestors.unshift(route)
    parent = route.parent
  }

  const navItems = (mobile = false) => (
    <>
      {mainLinks.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `${mobile ? 'mobile-nav-link' : 'nav-link'}${isActive ? ' is-active' : ''}`
          }
        >
          <Icon name={item.icon} size={20} />
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        className={mobile ? 'mobile-nav-link' : 'nav-link'}
        onClick={() => setMoreOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={moreOpen}
      >
        <Icon name="menu" size={20} />
        <span>{copy.presentation.more}</span>
      </button>
    </>
  )
  return (
    <div className={`app-shell${imported ? ' has-navigation' : ' is-guest'}`}>
      <a href="#main-content" className="skip-link">
        {copy.presentation.skipToContent}
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink
            to={routes.home.path}
            className="brand-link"
            aria-label={copy.AppShell.playYourselfHome}
          >
            <span className="mirror-mark" aria-hidden="true">
              <i />
              <i />
            </span>
            <span>
              {copy.presentation.play}
              <span className="brand-accent">{copy.presentation.yourself}</span>
              <span className="brand-period">.</span>
            </span>
          </NavLink>
          <div className="header-actions">
            {isMockMode && <span className="demo-badge">{copy.presentation.demoData}</span>}
            {imported && username && <span className="user-pill">{username}</span>}
            <label className="theme-control">
              <span className="sr-only">{copy.presentation.theme}</span>
              <select
                aria-label={copy.presentation.theme}
                value={settings.theme}
                onChange={(e) => updateSettings({ theme: e.target.value as typeof settings.theme })}
              >
                <option value="system">{copy.presentation.systemTheme}</option>
                <option value="light">{copy.presentation.lightTheme}</option>
                <option value="dark">{copy.presentation.darkTheme}</option>
              </select>
            </label>
          </div>
        </div>
      </header>
      {imported && (
        <aside className="app-sidebar">
          <p className="sidebar-caption">{copy.presentation.tHEMIRROR}</p>
          <nav className="desktop-nav" aria-label={copy.presentation.primaryNavigation}>
            {navItems()}
          </nav>
          <p className="sidebar-footnote">
            {copy.presentation.yourGames}
            <br />
            {copy.presentation.yourOpponent}
            <br />
            <span>{copy.presentation.yourNextMove}</span>
          </p>
        </aside>
      )}
      <main className="app-main" id="main-content" tabIndex={-1}>
        {location.pathname !== routes.home.path && (
          <div className="page-navigation">
            <button type="button" className="btn btn-ghost" onClick={goBack}>
              <Icon name="chevron-left" size={16} />
              {copy.back}
            </button>
            <nav className="breadcrumbs" aria-label={copy.breadcrumbs}>
              {ancestors.map((route) => (
                <Link key={route.path} to={route.path}>
                  {route.label}
                </Link>
              ))}
              <span aria-current="page">{current?.label ?? copy.NotFoundPage.pageNotFound}</span>
            </nav>
          </div>
        )}
        <Outlet context={{ goBack }} />
      </main>
      {imported && (
        <nav className="mobile-bottom-nav" aria-label={copy.presentation.mobileNavigation}>
          {navItems(true)}
        </nav>
      )}
      <DialogNavigation open={moreOpen} onClose={() => setMoreOpen(false)} />
      {moreOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-title"
        >
          <div className="modal-card more-menu">
            <h2 id="more-title">{copy.presentation.more}</h2>
            {[routes.review, routes.settings, routes.about].map((item) => (
              <Link
                key={item.path}
                to={item.path}
                replace
                onClick={() => setMoreOpen(false)}
                className="nav-link"
              >
                <Icon name={item.icon} size={20} />
                {item.label}
                <Icon name="chevron-right" size={16} />
              </Link>
            ))}
            <button className="btn btn-secondary" onClick={() => setMoreOpen(false)}>
              {copy.presentation.close}
            </button>
          </div>
        </div>
      )}
      <ToastViewport />
    </div>
  )
}
