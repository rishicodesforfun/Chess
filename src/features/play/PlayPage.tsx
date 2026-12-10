import type { Key } from '@lichess-org/chessground/types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getOpponentMove, offerDrawToClone } from '../../api/client'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useSettings } from '../../state/SettingsContext'
import { useToast } from '../../state/ToastContext'
import type {
  Color,
  MoveRecord,
  Orientation,
  PendingPromotion,
  PlayMode,
  PromotionPiece,
  RatingBand,
} from '../../types'
import { GameOverDialog } from './GameOverDialog'
import { MoveList } from './MoveList'
import { PlayBoard } from './PlayBoard'
import { PlayerCard } from './PlayerCard'
import { PromotionDialog } from './PromotionDialog'
import { ShortcutsDialog } from './ShortcutsDialog'
import {
  INITIAL_FEN,
  applyMove,
  applyUciOrSanMove,
  clampViewPly,
  createChessAt,
  getBoardViewState,
  isPromotionMove,
  oppositeColor,
  pickDemoLegalMove,
} from './gameLogic'
import { playMoveSound } from './sound'
import './play.css'

const RATING_BANDS: RatingBand[] = ['1100', '1300', '1500', '1700', '1900']

export function PlayPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { settings, updateSettings } = useSettings()
  const { username, selectedVersion, isMockMode } = useActiveUser()
  const { pushToast } = useToast()

  const mode: PlayMode = searchParams.get('mode') === 'clone' ? 'clone' : 'local'
  const drawControllerRef = useRef<AbortController | null>(null)
  const [drawPending, setDrawPending] = useState(false)
  const [playerColor, setPlayerColor] = useState<Color>('white')
  const [orientation, setOrientation] = useState<Orientation>('white')
  const [ratingBand, setRatingBand] = useState<RatingBand>('1500')
  const [moves, setMoves] = useState<MoveRecord[]>([])
  const [viewPly, setViewPly] = useState<number | null>(null)
  const [resignedBy, setResignedBy] = useState<Color | null>(null)
  const [agreedDraw, setAgreedDraw] = useState(false)
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState<{ from: Key; to: Key } | null>(null)
  const [confirmResignOpen, setConfirmResignOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [gameOverDismissed, setGameOverDismissed] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  const viewState = useMemo(
    () => getBoardViewState(INITIAL_FEN, moves, viewPly, resignedBy, agreedDraw),
    [moves, viewPly, resignedBy, agreedDraw],
  )

  const liveTurn: Color = useMemo(() => {
    const chess = createChessAt(INITIAL_FEN, moves)
    return chess.turn() === 'w' ? 'white' : 'black'
  }, [moves])

  const isCloneTurn =
    mode === 'clone' &&
    !viewState.isViewingHistory &&
    viewState.liveResult === null &&
    liveTurn !== playerColor

  const isThinking = isCloneTurn && apiError === null
  const boardDisabled =
    viewState.isViewingHistory ||
    viewState.liveResult !== null ||
    pendingPromotion !== null ||
    pendingConfirm !== null ||
    isCloneTurn

  const playSoundForMove = useCallback(
    (record: MoveRecord) => {
      if (record.isCheck) playMoveSound('check', settings.soundEnabled)
      else if (record.captured) playMoveSound('capture', settings.soundEnabled)
      else playMoveSound('move', settings.soundEnabled)
    },
    [settings.soundEnabled],
  )

  const commitMove = useCallback(
    (from: Key, to: Key, promotion?: PromotionPiece): boolean => {
      const next = applyMove(INITIAL_FEN, moves, { from, to, promotion })
      if (!next) return false
      setMoves((prev) => [...prev, next])
      setViewPly(null)
      setApiError(null)
      playSoundForMove(next)
      return true
    },
    [moves, playSoundForMove],
  )

  const resetGame = useCallback(
    (nextMode: PlayMode = mode, nextColor: Color = playerColor) => {
      drawControllerRef.current?.abort()
      drawControllerRef.current = null
      setDrawPending(false)
      setMoves([])
      setViewPly(null)
      setResignedBy(null)
      setAgreedDraw(false)
      setPendingPromotion(null)
      setPendingConfirm(null)
      setGameOverDismissed(false)
      setApiError(null)
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (nextMode === 'clone') next.set('mode', 'clone')
          else next.delete('mode')
          return next
        },
        { replace: true },
      )
      setPlayerColor(nextColor)
      if (nextMode === 'clone') setOrientation(nextColor)
    },
    [mode, playerColor, setSearchParams],
  )

  useEffect(() => () => drawControllerRef.current?.abort(), [])

  useEffect(() => {
    if (viewState.liveResult) drawControllerRef.current?.abort()
  }, [viewState.liveResult])

  useEffect(() => {
    if (!isCloneTurn || apiError !== null) return
    const controller = new AbortController()
    const snapshot = moves
    const fen = createChessAt(INITIAL_FEN, snapshot).fen()

    void (async () => {
      try {
        if (isMockMode) {
          const demoMove = pickDemoLegalMove(INITIAL_FEN, snapshot)
          if (!controller.signal.aborted && demoMove) {
            setMoves((prev) => (prev.length === snapshot.length ? [...prev, demoMove] : prev))
            setViewPly(null)
            playSoundForMove(demoMove)
          }
          return
        }

        const res = await getOpponentMove(
          { fen, username: username || undefined, version: selectedVersion, ratingBand },
          controller.signal,
        )
        if (controller.signal.aborted) return

        const applied =
          res.from && res.to
            ? applyMove(INITIAL_FEN, snapshot, {
                from: res.from as Key,
                to: res.to as Key,
                promotion: res.promotion,
              })
            : applyUciOrSanMove(INITIAL_FEN, snapshot, res.move)

        if (!applied) {
          setApiError(`Backend returned an invalid move: "${res.move}".`)
          return
        }

        setMoves((prev) => (prev.length === snapshot.length ? [...prev, applied] : prev))
        setViewPly(null)
        playSoundForMove(applied)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setApiError(err instanceof Error ? err.message : 'Unable to reach the backend.')
      }
    })()

    return () => controller.abort()
  }, [
    isCloneTurn,
    apiError,
    moves,
    isMockMode,
    username,
    selectedVersion,
    ratingBand,
    retryCount,
    playSoundForMove,
  ])

  const handleBoardMove = useCallback(
    (from: Key, to: Key): boolean => {
      if (boardDisabled) return false
      const liveChess = createChessAt(INITIAL_FEN, moves)
      if (isPromotionMove(liveChess, from, to)) {
        setPendingPromotion({ from, to, color: liveTurn })
        return false
      }
      if (settings.confirmMoves) {
        setPendingConfirm({ from, to })
        return false
      }
      return commitMove(from, to)
    },
    [boardDisabled, moves, liveTurn, settings.confirmMoves, commitMove],
  )

  const handleSelectPly = useCallback(
    (ply: number) => setViewPly(clampViewPly(ply, moves.length)),
    [moves.length],
  )

  const gameOverOpen = viewState.liveResult !== null && !gameOverDismissed
  const modalOpen =
    pendingPromotion !== null ||
    pendingConfirm !== null ||
    confirmResignOpen ||
    shortcutsOpen ||
    gameOverOpen

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (modalOpen) {
        if (shortcutsOpen && event.key === '?') {
          event.preventDefault()
          setShortcutsOpen(false)
        }
        return
      }
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return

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
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setOrientation((prev) => oppositeColor(prev))
      } else if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        resetGame()
      } else if (event.key === '?') {
        event.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modalOpen, shortcutsOpen, handleSelectPly, viewState.activePly, moves.length, resetGame])

  const handleOfferDraw = async () => {
    if (viewState.liveResult || moves.length === 0 || drawControllerRef.current) return
    if (mode === 'local') {
      setAgreedDraw(true)
      pushToast('Draw agreed.', 'info')
      return
    }
    const controller = new AbortController()
    drawControllerRef.current = controller
    setDrawPending(true)
    try {
      const response = await offerDrawToClone(
        viewState.fen,
        username || undefined,
        controller.signal,
      )
      if (controller.signal.aborted) return
      if (response.accepted) setAgreedDraw(true)
      pushToast(response.message, response.accepted ? 'success' : 'info')
    } catch (err) {
      if (controller.signal.aborted) return
      pushToast(err instanceof Error ? err.message : 'Draw offer failed.', 'error')
    } finally {
      if (drawControllerRef.current === controller) {
        drawControllerRef.current = null
        setDrawPending(false)
      }
    }
  }

  const topColor: Color = orientation === 'white' ? 'black' : 'white'
  const bottomColor: Color = orientation
  const lastMoveRecord = moves.length > 0 ? moves[moves.length - 1] : null
  const srText = viewState.liveResult
    ? viewState.liveResult.label
    : lastMoveRecord
      ? `${lastMoveRecord.color} played ${lastMoveRecord.san}. ${viewState.statusText}`
      : viewState.statusText

  return (
    <section className="play-layout" aria-label="Play chess">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srText}
      </div>

      <div className="board-column">
        <PlayerCard
          color={topColor}
          name={
            mode === 'clone' && topColor !== playerColor
              ? `${username || 'Clone'} (${selectedVersion})`
              : topColor === 'white'
                ? 'White'
                : 'Black'
          }
          subtitle={mode === 'clone' && topColor !== playerColor ? `Band ${ratingBand}` : 'Human'}
          captured={
            topColor === 'white'
              ? viewState.material.capturedByWhite
              : viewState.material.capturedByBlack
          }
          advantage={
            topColor === 'white'
              ? Math.max(0, viewState.material.whiteAdvantage)
              : Math.max(0, -viewState.material.whiteAdvantage)
          }
          isTurn={viewState.liveResult === null && viewState.turnColor === topColor}
          isThinking={isThinking && topColor !== playerColor}
        />

        <div className="board-stage">
          <PlayBoard
            fen={viewState.fen}
            orientation={orientation}
            turnColor={viewState.turnColor}
            dests={viewState.dests}
            check={viewState.checkColor ?? false}
            lastMove={viewState.lastMove}
            movableColor={mode === 'clone' ? playerColor : viewState.turnColor}
            disabled={boardDisabled}
            onMove={handleBoardMove}
          />
          {pendingPromotion && (
            <PromotionDialog
              color={pendingPromotion.color}
              onSelect={(piece) => {
                commitMove(pendingPromotion.from, pendingPromotion.to, piece)
                setPendingPromotion(null)
              }}
              onCancel={() => setPendingPromotion(null)}
            />
          )}
        </div>

        <PlayerCard
          color={bottomColor}
          name={
            mode === 'clone' && bottomColor !== playerColor
              ? `${username || 'Clone'} (${selectedVersion})`
              : bottomColor === 'white'
                ? 'White'
                : 'Black'
          }
          subtitle={
            mode === 'clone' && bottomColor !== playerColor ? `Band ${ratingBand}` : 'Human'
          }
          captured={
            bottomColor === 'white'
              ? viewState.material.capturedByWhite
              : viewState.material.capturedByBlack
          }
          advantage={
            bottomColor === 'white'
              ? Math.max(0, viewState.material.whiteAdvantage)
              : Math.max(0, -viewState.material.whiteAdvantage)
          }
          isTurn={viewState.liveResult === null && viewState.turnColor === bottomColor}
          isThinking={isThinking && bottomColor !== playerColor}
        />
      </div>

      <aside className="play-sidebar">
        <div className="sidebar-head">
          <div>
            <p className="control-label">{mode === 'clone' ? 'Vs Clone' : 'Local board'}</p>
            <h1 className="sidebar-status">{viewState.statusText}</h1>
          </div>
          <div className="sidebar-toolbar">
            <button
              type="button"
              className="icon-btn"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
              title="Toggle move sounds"
            >
              <Icon name={settings.soundEnabled ? 'sound-on' : 'sound-off'} size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setOrientation((prev) => oppositeColor(prev))}
              aria-label="Flip board"
              title="Flip board (F)"
            >
              <Icon name="flip" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Icon name="help" size={18} />
            </button>
          </div>
        </div>

        <div className="clone-controls">
          <div>
            <label htmlFor="play-mode" className="control-label">
              Opponent
            </label>
            <select
              id="play-mode"
              className="select"
              value={mode}
              onChange={(e) => resetGame(e.target.value as PlayMode, playerColor)}
            >
              <option value="local">Local 2-player</option>
              <option value="clone">Your clone ({selectedVersion})</option>
            </select>
          </div>

          <div>
            <label htmlFor="rating-band" className="control-label">
              Clone band
            </label>
            <select
              id="rating-band"
              className="select tabular-nums"
              value={ratingBand}
              disabled={mode !== 'clone'}
              onChange={(e) => setRatingBand(e.target.value as RatingBand)}
            >
              {RATING_BANDS.map((band) => (
                <option key={band} value={band}>
                  ~{band}
                </option>
              ))}
            </select>
          </div>
        </div>

        {viewState.isViewingHistory && (
          <div className="banner banner-info" style={{ borderRadius: 0 }}>
            <span>
              Viewing move <strong className="tabular-nums">{viewState.activePly}</strong> of{' '}
              <strong className="tabular-nums">{moves.length}</strong>
            </span>
            <button type="button" className="btn btn-secondary" onClick={() => setViewPly(null)}>
              Live
            </button>
          </div>
        )}

        {apiError && (
          <div className="banner banner-danger" style={{ borderRadius: 0 }} role="alert">
            <span>{apiError}</span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setApiError(null)
                setRetryCount((c) => c + 1)
              }}
            >
              Retry
            </button>
          </div>
        )}

        <MoveList moves={moves} activePly={viewState.activePly} onSelectPly={handleSelectPly} />

        <div className="sidebar-actions">
          <button type="button" className="btn btn-primary" onClick={() => resetGame()}>
            <Icon name="plus" size={16} />
            <span>New</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={viewState.liveResult !== null || moves.length === 0 || drawPending}
            onClick={() => void handleOfferDraw()}
          >
            {drawPending ? 'Offering draw…' : 'Draw'}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={viewState.liveResult !== null || moves.length === 0}
            onClick={() => setConfirmResignOpen(true)}
          >
            <Icon name="flag" size={16} />
            <span>Resign</span>
          </button>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmResignOpen}
        title="Resign this game?"
        description="This will end the current game and award the win to your opponent."
        confirmLabel="Resign"
        destructive
        onConfirm={() => {
          setResignedBy(mode === 'clone' ? playerColor : liveTurn)
          setConfirmResignOpen(false)
        }}
        onCancel={() => setConfirmResignOpen(false)}
      />

      <ConfirmDialog
        open={pendingConfirm !== null}
        title="Confirm move"
        description={pendingConfirm ? `Play ${pendingConfirm.from} to ${pendingConfirm.to}?` : ''}
        confirmLabel="Confirm"
        onConfirm={() => {
          if (pendingConfirm) commitMove(pendingConfirm.from, pendingConfirm.to)
          setPendingConfirm(null)
        }}
        onCancel={() => setPendingConfirm(null)}
      />

      <GameOverDialog
        result={viewState.liveResult}
        open={gameOverOpen}
        onReview={() => navigate('/review', { state: { moves } })}
        onNewGame={() => resetGame()}
        onClose={() => setGameOverDismissed(true)}
      />

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </section>
  )
}
