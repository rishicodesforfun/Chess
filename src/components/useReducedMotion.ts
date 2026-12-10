import { useSyncExternalStore } from 'react'
import { useSettings } from '../state/SettingsContext'

const query = '(prefers-reduced-motion: reduce)'
function subscribe(callback: () => void) {
  const media = window.matchMedia?.(query)
  media?.addEventListener('change', callback)
  return () => media?.removeEventListener('change', callback)
}
const snapshot = () => window.matchMedia?.(query).matches ?? false

export function useReducedMotion() {
  const { settings } = useSettings()
  const system = useSyncExternalStore(subscribe, snapshot, () => true)
  return system || settings.reducedMotion
}
