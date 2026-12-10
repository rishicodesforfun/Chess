import { copy } from '../../content/copy'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Color, Dests, Key } from '@lichess-org/chessground/types'
import { useEffect, useRef } from 'react'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import '../../components/boardThemes.css'
import { useBoardPalette } from '../../components/useBoardPalette'
import { useReducedMotion } from '../../components/useReducedMotion'
import { useSettings } from '../../state/SettingsContext'

export interface PlayBoardProps {
  fen: string
  orientation: Color
  turnColor: Color
  dests: Dests
  check?: Color | boolean
  lastMove?: [Key, Key]
  lastMoveIdentity?: 'you' | 'clone'
  movableColor: Color | 'both'
  disabled: boolean
  onMove: (from: Key, to: Key) => boolean
}

export function PlayBoard({
  fen,
  orientation,
  turnColor,
  dests,
  check = false,
  lastMove,
  lastMoveIdentity,
  movableColor,
  disabled,
  onMove,
}: PlayBoardProps) {
  const { settings, resolvedTheme } = useSettings()
  const palette = useBoardPalette()
  const reduced = useReducedMotion()
  const elRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<Api | null>(null)
  const onMoveRef = useRef(onMove)
  const fenRef = useRef(fen)
  const disabledRef = useRef(disabled)

  useEffect(() => {
    onMoveRef.current = onMove
    fenRef.current = fen
    disabledRef.current = disabled
  }, [onMove, fen, disabled])

  const animDuration =
    reduced || settings.animationSpeed === 'off'
      ? 0
      : settings.animationSpeed === 'fast'
        ? 120
        : 180

  useEffect(() => {
    const el = elRef.current
    if (!el) return

    const api = Chessground(el, {
      fen,
      orientation,
      turnColor,
      check,
      lastMove,
      coordinates: settings.showCoordinates,
      premovable: { enabled: false },
      highlight: { lastMove: true, check: true },
      animation: { enabled: animDuration > 0, duration: animDuration },
      movable: {
        free: false,
        color: disabled ? undefined : movableColor,
        dests: disabled ? new Map() : dests,
        showDests: !disabled,
        events: {
          after: (from, to) => {
            if (disabledRef.current || !onMoveRef.current(from, to)) {
              api.set({ fen: fenRef.current })
            }
          },
        },
      },
      draggable: { enabled: !disabled },
      selectable: { enabled: !disabled },
    })

    apiRef.current = api
    return () => {
      api.destroy()
      apiRef.current = null
    }
    // Created once on mount and synchronized via api.set() below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const api = apiRef.current
    if (!api) return
    api.set({
      fen,
      orientation,
      turnColor,
      check,
      lastMove,
      coordinates: settings.showCoordinates,
      animation: { enabled: animDuration > 0, duration: animDuration },
      movable: {
        free: false,
        color: disabled ? undefined : movableColor,
        dests: disabled ? new Map() : dests,
        showDests: !disabled,
      },
      draggable: { enabled: !disabled },
      selectable: { enabled: !disabled },
    })
  }, [
    fen,
    orientation,
    turnColor,
    dests,
    check,
    lastMove,
    movableColor,
    disabled,
    settings.showCoordinates,
    animDuration,
  ])

  useEffect(() => {
    const color = getComputedStyle(document.documentElement)
      .getPropertyValue(lastMoveIdentity === 'clone' ? '--clone' : '--you')
      .trim()
    const api = apiRef.current
    if (!api) return
    api.set({
      drawable: {
        autoShapes:
          lastMove && lastMoveIdentity
            ? [{ orig: lastMove[0], dest: lastMove[1], brush: 'mirror' }]
            : [],
        brushes: {
          ...api.state.drawable.brushes,
          mirror: { key: 'mirror', color, opacity: 0.75, lineWidth: 6 },
        },
      },
    })
  }, [lastMove, lastMoveIdentity, resolvedTheme])

  const pieceClass = settings.pieceSet === 'alpha' ? ' piece-set-contrast' : ''

  return (
    <div
      ref={elRef}
      className={`play-board board-theme-${palette}${lastMoveIdentity ? ' last-move-' + lastMoveIdentity : ''}${pieceClass}`}
      role="region"
      aria-label={copy.PlayBoard.chessboard}
    />
  )
}
