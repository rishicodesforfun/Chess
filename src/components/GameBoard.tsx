import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Color, Dests, Key } from '@lichess-org/chessground/types'
import { useEffect, useRef } from 'react'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'

export interface GameBoardProps {
  fen: string
  orientation: Color
  turnColor?: Color
  dests?: Dests
  check?: Color | boolean
  lastMove?: [Key, Key]
  movableColor?: Color | 'both'
  disabled?: boolean
  onMove: (from: Key, to: Key) => boolean
}

export function GameBoard({
  fen,
  orientation,
  turnColor = 'white',
  dests,
  check = false,
  lastMove,
  movableColor = 'both',
  disabled = false,
  onMove,
}: GameBoardProps) {
  const boardElement = useRef<HTMLDivElement>(null)
  const boardApi = useRef<Api | null>(null)
  const onMoveRef = useRef(onMove)
  const fenRef = useRef(fen)
  const disabledRef = useRef(disabled)

  useEffect(() => {
    onMoveRef.current = onMove
    fenRef.current = fen
    disabledRef.current = disabled
  }, [onMove, fen, disabled])

  useEffect(() => {
    const element = boardElement.current
    if (!element) return

    const api = Chessground(element, {
      fen,
      orientation,
      turnColor,
      check,
      lastMove,
      coordinates: true,
      highlight: {
        lastMove: true,
        check: true,
      },
      animation: {
        enabled: true,
        duration: 150,
      },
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
      draggable: {
        enabled: !disabled,
      },
      selectable: {
        enabled: !disabled,
      },
    })

    boardApi.current = api

    return () => {
      api.destroy()
      boardApi.current = null
    }
    // Chessground instance is created once on mount and updated via api.set(...) below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const api = boardApi.current
    if (!api) return

    api.set({
      fen,
      orientation,
      turnColor,
      check,
      lastMove,
      movable: {
        free: false,
        color: disabled ? undefined : movableColor,
        dests: disabled ? new Map() : (dests ?? new Map()),
        showDests: !disabled,
      },
      draggable: {
        enabled: !disabled,
      },
      selectable: {
        enabled: !disabled,
      },
    })
  }, [fen, orientation, turnColor, dests, check, lastMove, movableColor, disabled])

  return (
    <div
      className={`chessboard${disabled ? ' chessboard--disabled' : ''}`}
      ref={boardElement}
      aria-label="Chessboard"
    />
  )
}
