import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getCloneStatus, getCloneVersions, getPlayerStats } from '../api/client'
import { useActiveUser } from './ActiveUserContext'

const key = 'playyourself.imported.v1'
const ImportContext = createContext({
  imported: false,
  markImported: (_username: string) => {
    void _username
  },
})

export function ImportProvider({ children }: { children: ReactNode }) {
  const { username, isMockMode } = useActiveUser()
  const [completed, setCompleted] = useState(() => {
    try {
      return localStorage.getItem(key) ?? ''
    } catch {
      return ''
    }
  })
  const markImported = useCallback((user: string) => {
    setCompleted(user)
    try {
      localStorage.setItem(key, user)
    } catch {
      /* In-memory completion still works. */
    }
  }, [])
  const imported = isMockMode || (!!username && completed === username)

  // Existing users can recover the capability without changing API or user-state contracts.
  useEffect(() => {
    if (!username || imported) return
    let active = true
    void Promise.allSettled([
      getPlayerStats(username),
      getCloneVersions(username),
      getCloneStatus(username),
    ]).then(([stats, versions, job]) => {
      if (!active) return
      if (
        (stats.status === 'fulfilled' && stats.value?.totalGames > 0) ||
        (versions.status === 'fulfilled' && versions.value?.versions.length > 0) ||
        (job.status === 'fulfilled' &&
          ['analysing', 'training', 'ready'].includes(job.value?.stage))
      )
        markImported(username)
    })
    return () => {
      active = false
    }
  }, [username, imported, markImported])

  return (
    <ImportContext.Provider value={{ imported, markImported }}>{children}</ImportContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useImport() {
  return useContext(ImportContext)
}
