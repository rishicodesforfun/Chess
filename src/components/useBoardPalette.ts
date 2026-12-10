import { useState } from 'react'
import { useSettings } from '../state/SettingsContext'

// Keep existing saved palettes. Fresh boards use the new neutral presentation.
export function useBoardPalette() {
  const { settings } = useSettings()
  const [hasSavedPalette] = useState(() => {
    try { return !!JSON.parse(localStorage.getItem('playyourself.settings.v1') ?? 'null')?.boardTheme } catch { return false }
  })
  return !hasSavedPalette && settings.boardTheme === 'brown' ? 'mirror' : settings.boardTheme
}
