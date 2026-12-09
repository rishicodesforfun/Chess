import type { Key } from '@lichess-org/chessground/types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getOpponentMove } from '../api/client'
import { GameBoard } from '../components/GameBoard'
import { MoveList } from '../components/MoveList'
import { PromotionPicker } from '../components/PromotionPicker'
import {
  INITIAL_FEN,
  applyMove,
  applyUciOrSanMove,
  clampViewPly,
  createChessAt,
  getBoardViewState,
  isPromotionMove,
  oppositeColor,
} from '../lib/game'
import type {
  Color,
  GameMode,
  MoveRecord,
  Orientation,
  PendingPromotion,
  PromotionPiece,
} from '../types'

interface PlayerBarProps {
  color: Color
  label: string
  isTurn: boolean
  isThinking: boolean
}

function PlayerBar({ color, label, isTurn, isThinking }: PlayerBarProps) {
  return (
    <div className={`player-label${isTurn ? ' is-turn' : ''}`}>
      <span className={`piece-dot ${color}`} aria-hidden="true" />
      <span>{color === 'white' ? 'White' : 'Black'}</span>
      <span className="player-role">{label}</span>
      {isThinking ? (
        <span className="turn-badge is-thinking">Thinking…</span>
      ) : isTurn ? (
        <span className="turn-badge">To move</span>
      ) : null}
    </div>
  )
}

export function PlayPage() {
  const [mode, setMode] = useState<GameMode>('local')
  const [playerColor, setPlayerColor] = useState<Color>('white')
  const [orientation, setOrientation] = useState<Orientation>('white')
  const [moves, setMoves] = useState<MoveRecord[]>([])
  const [viewPly, setViewPly] = useState<number | null>(null)
  const [resignedBy, setResignedBy] = useState<Color | null>(null)
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  const viewState = useMemo(
    () => getBoardViewState(INITIAL_FEN, moves, viewPly, resignedBy),
    [moves, viewPly, resignedBy],
  )

  const liveTurnColor: Color = useMemo(() => {
    const live = createChessAt(INITIAL_FEN, moves)
    return live.turn() === 'w' ? 'white' : 'black'
  }, [moves])

  const isEngineTurn =
    mode === 'engine' &&
    !viewState.isViewingHistory &&
    viewState.liveResult === null &&
    liveTurnColor !== playerColor

  const isThinking = isEngineTurn && apiError === null

  const boardDisabled =
    viewState.isViewingHistory ||
    viewState.liveResult !== null ||
    pendingPromotion !== null ||
    isEngineTurn

  const movableColor: Color | 'both' = mode === 'engine' ? playerColor : viewState.turnColor

  useEffect(() => {
    if (!isEngineTurn || apiError !== null) return
    const controller = new AbortController()
    const liveChess = createChessAt(INITIAL_FEN, moves)
    const snapshotMoves = moves

    void (async () => {
      try {
        const response = await getOpponentMove(liveChess.fen(), controller.signal)
        if (controller.signal.aborted) return

        const candidate =
          response.from && response.to
            ? applyMove(INITIAL_FEN, snapshotMoves, {
                from: response.from as Key,
                to: response.to as Key,
                promotion: response.promotion,
              })
            : applyUciOrSanMove(INITIAL_FEN, snapshotMoves, response.move)

        if (!candidate) {
          setApiError(`Backend returned an illegal or unrecognized move: "${response.move}".`)
          return
        }

        setMoves((prev) => (prev.length === snapshotMoves.length ? [...prev, candidate] : prev))
        setViewPly(null)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setApiError(
          error instanceof Error ? error.message : 'Failed to fetch move from the backend.',
        )
      }
    })()

    return () => controller.abort()
  }, [isEngineTurn, apiError, moves, retryToken])

  const commitMove = useCallback(
    (from: Key, to: Key, promotion?: PromotionPiece): boolean => {
      const nextMove = applyMove(INITIAL_FEN, moves, { from, to, promotion })
      if (!nextMove) return false

      setMoves((prev) => [...prev, nextMove])
      setViewPly(null)
      setApiError(null)
      return true
    },
    [moves],
  )

  const handleBoardMove = useCallback(
    (from: Key, to: Key): boolean => {
      if (boardDisabled) return false

      const liveChess = createChessAt(INITIAL_FEN, moves)
      if (isPromotionMove(liveChess, from, to)) {
        setPendingPromotion({ from, to, color: liveTurnColor })
        return false
      }

      return commitMove(from, to)
    },
    [boardDisabled, moves, liveTurnColor, commitMove],
  )

  const handlePromotionSelect = useCallback(
    (piece: PromotionPiece) => {
      if (!pendingPromotion) return
      commitMove(pendingPromotion.from, pendingPromotion.to, piece)
      setPendingPromotion(null)
    },
    [pendingPromotion, commitMove],
  )

  const handleSelectPly = useCallback(
    (targetPly: number) => {
      setViewPly(clampViewPly(targetPly, moves.length))
    },
    [moves.length],
  )

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (pendingPromotion) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        handleSelectPly(viewState.activePly - 1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        handleSelectPly(viewState.activePly + 1)
      } else if (event.key === 'Home') {
        event.preventDefault()
        handleSelectPly(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        handleSelectPly(moves.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pendingPromotion, handleSelectPly, viewState.activePly, moves.length])

  function resetGame(nextMode: GameMode = mode, nextPlayerColor: Color = playerColor) {
    setMoves([])
    setViewPly(null)
    setResignedBy(null)
    setPendingPromotion(null)
    setApiError(null)
    setMode(nextMode)
    setPlayerColor(nextPlayerColor)
    if (nextMode === 'engine') {
      setOrientation(nextPlayerColor)
    }
  }

  function handleResign() {
    if (viewState.liveResult !== null) return
    const sideResigning = mode === 'engine' ? playerColor : liveTurnColor
    setResignedBy(sideResigning)
    setPendingPromotion(null)
    setApiError(null)
  }

  const topColor: Color = orientation === 'white' ? 'black' : 'white'
  const bottomColor: Color = orientation

  function getPlayerLabel(color: Color): string {
    if (mode === 'local') return 'Local player'
    return color === playerColor ? 'You' : 'Engine (API)'
  }

  function isPlayerThinking(color: Color): boolean {
    return isThinking && mode === 'engine' && color === oppositeColor(playerColor)
  }

  return (
    <section className="game-layout" aria-label="Chess game">
      <div className="board-column">
        <PlayerBar
          color={topColor}
          label={getPlayerLabel(topColor)}
          isTurn={viewState.liveResult === null && viewState.turnColor === topColor}
          isThinking={isPlayerThinking(topColor)}
        />

        <div className="board-stage">
          <GameBoard
            fen={viewState.fen}
            orientation={orientation}
            turnColor={viewState.turnColor}
            dests={viewState.dests}
            check={viewState.checkColor ?? false}
            lastMove={viewState.lastMove}
            movableColor={movableColor}
            disabled={boardDisabled}
            onMove={handleBoardMove}
          />

          {pendingPromotion && (
            <PromotionPicker
              color={pendingPromotion.color}
              onSelect={handlePromotionSelect}
              onCancel={() => setPendingPromotion(null)}
            />
          )}
        </div>

        <PlayerBar
          color={bottomColor}
          label={getPlayerLabel(bottomColor)}
          isTurn={viewState.liveResult === null && viewState.turnColor === bottomColor}
          isThinking={isPlayerThinking(bottomColor)}
        />
      </div>

      <aside className="game-panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">
              {mode === 'local' ? 'Local 2-player board' : 'Vs Engine (POST /move)'}
            </p>
            <h1>{viewState.statusText}</h1>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={() => setOrientation((side) => (side === 'white' ? 'black' : 'white'))}
            aria-label="Flip board"
            title="Flip board"
          >
            ↻
          </button>
        </div>

        <div className="mode-controls" role="group" aria-label="Opponent mode">
          <button
            type="button"
            className={`mode-chip${mode === 'local' ? ' is-selected' : ''}`}
            onClick={() => resetGame('local', playerColor)}
            aria-pressed={mode === 'local'}
          >
            Local 2P
          </button>
          <button
            type="button"
            className={`mode-chip${mode === 'engine' ? ' is-selected' : ''}`}
            onClick={() => resetGame('engine', playerColor)}
            aria-pressed={mode === 'engine'}
          >
            Vs Engine
          </button>
          {mode === 'engine' && (
            <button
              type="button"
              className="mode-chip"
              onClick={() => resetGame('engine', oppositeColor(playerColor))}
            >
              Play {playerColor === 'white' ? 'Black' : 'White'}
            </button>
          )}
        </div>

        {viewState.isViewingHistory && (
          <div className="panel-banner banner-history" role="status">
            <span>
              Viewing move {viewState.activePly} of {moves.length}
            </span>
            <button type="button" className="inline-action" onClick={() => setViewPly(null)}>
              Return to live
            </button>
          </div>
        )}

        {viewState.liveResult && (
          <div className="panel-banner banner-result" role="status">
            <span>{viewState.liveResult.label}</span>
            <button type="button" className="inline-action" onClick={() => resetGame()}>
              New game
            </button>
          </div>
        )}

        {apiError && (
          <div className="panel-banner banner-error" role="alert">
            <span>{apiError}</span>
            <button
              type="button"
              className="inline-action"
              onClick={() => {
                setApiError(null)
                setRetryToken((n) => n + 1)
              }}
            >
              Retry
            </button>
          </div>
        )}

        <MoveList moves={moves} activePly={viewState.activePly} onSelectPly={handleSelectPly} />

        <div className="panel-actions">
          <button type="button" className="primary-button" onClick={() => resetGame()}>
            New game
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={handleResign}
            disabled={viewState.liveResult !== null || moves.length === 0}
          >
            Resign
          </button>
        </div>
      </aside>
    </section>
  )
}
