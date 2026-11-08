import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import { useEffect, useRef } from 'react'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'

type ChessBoardProps = {
  fen: string
  orientation: 'white' | 'black'
  onMove: (from: string, to: string) => boolean
}

export function ChessBoard({ fen, orientation, onMove }: ChessBoardProps) {
  const boardElement = useRef<HTMLDivElement>(null)
  const boardApi = useRef<Api | null>(null)

  useEffect(() => {
    if (!boardElement.current) return

    boardApi.current?.destroy()
    boardApi.current = Chessground(boardElement.current, {
      fen,
      orientation,
      coordinates: true,
      movable: {
        free: false,
        color: 'both',
        showDests: true,
        events: {
          after: (from, to) => {
            if (!onMove(from, to)) boardApi.current?.set({ fen })
          },
        },
      },
    })

    return () => boardApi.current?.destroy()
  }, [fen, orientation, onMove])

  return <div className="chessboard" ref={boardElement} />
}
