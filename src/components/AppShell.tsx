import { NavLink, Outlet } from 'react-router-dom'
import { useActiveUser } from '../state/ActiveUserContext'
import { useSettings } from '../state/SettingsContext'
import { Icon, type IconName } from './Icon'
import { ToastViewport } from './ToastViewport'

interface NavItem {
  to: string
  label: string
  icon: IconName
}

const DESKTOP_LINKS: NavItem[] = [
  { to: '/', label: 'Import', icon: 'home' },
  { to: '/play', label: 'Play', icon: 'board' },
  { to: '/stats', label: 'Stats', icon: 'stats' },
  { to: '/versions', label: 'Versions', icon: 'versions' },
  { to: '/review', label: 'Review', icon: 'review' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
  { to: '/about', label: 'About', icon: 'about' },
]

const MOBILE_LINKS: NavItem[] = [
  { to: '/', label: 'Import', icon: 'home' },
  { to: '/play', label: 'Play', icon: 'board' },
  { to: '/stats', label: 'Stats', icon: 'stats' },
  { to: '/versions', label: 'Clones', icon: 'versions' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export function AppShell() {
  const { username, isMockMode } = useActiveUser()
  const { resolvedTheme, updateSettings } = useSettings()

  const toggleTheme = () => {
    updateSettings({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <NavLink to="/" className="brand-link" aria-label="Play Yourself home">
            <Icon name="board" size={20} />
            <span>
              play<span className="brand-accent">yourself</span>
            </span>
          </NavLink>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {DESKTOP_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
              >
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            {isMockMode && (
              <span className="demo-badge" title="Using fixture data because VITE_USE_MOCKS=true">
                Demo data
              </span>
            )}
            {username && (
              <span className="user-pill" title={`Active player: ${username}`}>
                <Icon name="user" size={14} />
                <span>{username}</span>
              </span>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Theme: ${resolvedTheme}`}
            >
              <Icon name={resolvedTheme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {MOBILE_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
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
