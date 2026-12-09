import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { isMockModeEnabled } from '../api/client'

const USERNAME_KEY = 'playyourself.username.v1'
const VERSION_KEY = 'playyourself.version.v1'

function safeGet(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}

function safeSet(key: string, value: string): void {
  try {
    if (value) window.localStorage.setItem(key, value)
    else window.localStorage.removeItem(key)
  } catch {
    // Ignore storage errors
  }
}

interface ActiveUserContextValue {
  username: string
  selectedVersion: string
  isMockMode: boolean
  setUsername: (next: string) => void
  setSelectedVersion: (version: string) => void
}

const ActiveUserContext = createContext<ActiveUserContextValue | null>(null)

export function ActiveUserProvider({ children }: { children: ReactNode }) {
  const isMockMode = isMockModeEnabled()
  const [username, setUsernameState] = useState<string>(() => {
    const stored = safeGet(USERNAME_KEY)
    if (stored) return stored
    return isMockMode ? 'demo_player' : ''
  })
  const [selectedVersion, setSelectedVersionState] = useState<string>(
    () => safeGet(VERSION_KEY) || 'v1',
  )

  const setUsername = useCallback((next: string) => {
    const trimmed = next.trim()
    setUsernameState(trimmed)
    safeSet(USERNAME_KEY, trimmed)
  }, [])

  const setSelectedVersion = useCallback((version: string) => {
    setSelectedVersionState(version)
    safeSet(VERSION_KEY, version)
  }, [])

  return (
    <ActiveUserContext.Provider
      value={{ username, selectedVersion, isMockMode, setUsername, setSelectedVersion }}
    >
      {children}
    </ActiveUserContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useActiveUser(): ActiveUserContextValue {
  const ctx = useContext(ActiveUserContext)
  if (!ctx) throw new Error('useActiveUser must be used inside ActiveUserProvider')
  return ctx
}
