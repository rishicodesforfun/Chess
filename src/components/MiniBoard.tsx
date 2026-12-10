import { copy } from '../content/copy'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Color } from '@lichess-org/chessground/types'
import { useEffect, useRef } from 'react'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import './boardThemes.css'
import './miniBoard.css'
import { useBoardPalette } from './useBoardPalette'
import { useSettings } from '../state/SettingsContext'

interface MiniBoardProps {
  fen: string
  orientation?: Color
  label?: string
}

export function MiniBoard({
  fen,
  orientation = 'white',
  label = copy.MiniBoard.positionPreview,
}: MiniBoardProps) {
  const elRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<Api | null>(null)
  const { settings } = useSettings()
  const palette = useBoardPalette()

  useEffect(() => {
    const el = elRef.current
    if (!el) return
    const api = Chessground(el, {
      fen,
      orientation,
      viewOnly: true,
      coordinates: settings.showCoordinates,
      animation: { enabled: false },
    })
    apiRef.current = api
    return () => {
      api.destroy()
      apiRef.current = null
    }
    // Created once on mount, updated below via api.set()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    apiRef.current?.set({
      fen,
      orientation,
      coordinates: settings.showCoordinates,
    })
  }, [fen, orientation, settings.showCoordinates])

  return (
    <div
      ref={elRef}
      className={`mini-board board-theme-${palette}`}
      role="img"
      aria-label={label}
    />
  )
}
