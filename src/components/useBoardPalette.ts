import { useState, useSyncExternalStore } from 'react'
import { useSettings } from '../state/SettingsContext'

function subscribe(callback: () => void) {
  window.addEventListener('boardpalettechange', callback)
  return () => window.removeEventListener('boardpalettechange', callback)
}

// Keep existing saved palettes. Fresh boards use the new neutral presentation.
export function useBoardPalette() {
  const { settings } = useSettings()
  const [mirrorDefault] = useState(() => {
    try {
      const saved = localStorage.getItem('playyourself.mirror-board.v1')
      if (saved !== null) return saved === 'true'
      const fresh = !JSON.parse(localStorage.getItem('playyourself.settings.v1') ?? 'null')
        ?.boardTheme
      localStorage.setItem('playyourself.mirror-board.v1', String(fresh))
      return fresh
    } catch {
      return true
    }
  })
  const mirror = useSyncExternalStore(
    subscribe,
    () => {
      try {
        const saved = localStorage.getItem('playyourself.mirror-board.v1')
        return saved === null ? mirrorDefault : saved === 'true'
      } catch {
        return mirrorDefault
      }
    },
    () => mirrorDefault,
  )
  return mirror && settings.boardTheme === 'brown' ? 'mirror' : settings.boardTheme
}
