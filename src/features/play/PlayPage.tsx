import { errorMessage } from '../../content/errors'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import type { Key } from '@lichess-org/chessground/types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getOpponentMove, offerDrawToClone } from '../../api/client'
import { ConfirmDialog, DialogNavigation } from '../../components/ConfirmDialog'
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
import { CloneVersionPicker } from './CloneVersionPicker'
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

interface SavedGame {
  moves: MoveRecord[]
  playerColor: Color
  orientation: Orientation
  ratingBand: RatingBand
  viewPly: number | null
  resignedBy: Color | null
  agreedDraw: boolean
  gameOverDismissed: boolean
}

function readSavedGame(key: string): Partial<SavedGame> {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (!saved || !Array.isArray(saved.moves)) return {}
    createChessAt(INITIAL_FEN, saved.moves)
    return {
      moves: saved.moves,
      playerColor: saved.playerColor === 'black' ? 'black' : 'white',
      orientation: saved.orientation === 'black' ? 'black' : 'white',
      ratingBand: RATING_BANDS.includes(saved.ratingBand) ? saved.ratingBand : '1500',
      viewPly: Number.isInteger(saved.viewPly)
        ? clampViewPly(saved.viewPly, saved.moves.length)
        : null,
      resignedBy: ['white', 'black'].includes(saved.resignedBy) ? saved.resignedBy : null,
      agreedDraw: saved.agreedDraw === true,
      gameOverDismissed: saved.gameOverDismissed === true,
    }
  } catch {
    return {}
  }
}

export function PlayPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { settings, updateSettings } = useSettings()
  const { username, selectedVersion, isMockMode } = useActiveUser()
  const { pushToast } = useToast()

  const mode: PlayMode = searchParams.get('mode') === 'clone' ? 'clone' : 'local'
  const storageKey =
    mode === 'local'
      ? 'playyourself.game.local'
      : `playyourself.game.clone.${username}.${selectedVersion}`
  const [saved] = useState(() => readSavedGame(storageKey))
  const [storageError, setStorageError] = useState(false)
  const drawControllerRef = useRef<AbortController | null>(null)
  const [drawPending, setDrawPending] = useState(false)
  const [playerColor, setPlayerColor] = useState<Color>(saved.playerColor ?? 'white')
  const [orientation, setOrientation] = useState<Orientation>(saved.orientation ?? 'white')
  const [ratingBand, setRatingBand] = useState<RatingBand>(saved.ratingBand ?? '1500')
  const [moves, setMoves] = useState<MoveRecord[]>(saved.moves ?? [])
  const [viewPly, setViewPly] = useState<number | null>(saved.viewPly ?? null)
  const [resignedBy, setResignedBy] = useState<Color | null>(saved.resignedBy ?? null)
  const [agreedDraw, setAgreedDraw] = useState(saved.agreedDraw ?? false)
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState<{ from: Key; to: Key } | null>(null)
  const [confirmResignOpen, setConfirmResignOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [gameOverDismissed, setGameOverDismissed] = useState(saved.gameOverDismissed ?? false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          moves,
          playerColor,
          orientation,
          ratingBand,
          viewPly,
          resignedBy,
          agreedDraw,
          gameOverDismissed,
        }),
      )
    } catch {
      // Report an external storage failure so refresh does not silently lose the game.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStorageError(true)
    }
  }, [
    storageKey,
    moves,
    playerColor,
    orientation,
    ratingBand,
    viewPly,
    resignedBy,
    agreedDraw,
    gameOverDismissed,
  ])

  const viewState = useMemo(
    () => getBoardViewState(INITIAL_FEN, moves, viewPly, resignedBy, agreedDraw),
    [moves, viewPly, resignedBy, agreedDraw],
  )

  const liveTurn: Color = useMemo(() => {
    const chess = createChessAt(INITIAL_FEN, moves)
    return chess.turn() === 'w' ? 'white' : 'black'
  }, [moves])

  const isCloneTurn = mode === 'clone' && viewState.liveResult === null && liveTurn !== playerColor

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
      if (nextMode !== mode) {
        const nextKey =
          nextMode === 'local'
            ? 'playyourself.game.local'
            : `playyourself.game.clone.${username}.${selectedVersion}`
        try {
          sessionStorage.removeItem(nextKey)
        } catch {
          /* The save warning handles unavailable storage. */
        }
      }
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
    [mode, playerColor, setSearchParams, username, selectedVersion],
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
          setApiError(copy.PlayPage.backendReturnedAnInvalidMove(res.move))
          return
        }

        setMoves((prev) => (prev.length === snapshot.length ? [...prev, applied] : prev))
        playSoundForMove(applied)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setApiError(errorMessage(err, copy.PlayPage.unableToReachTheBackend))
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
      pushToast(copy.PlayPage.drawAgreed, 'info')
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
      pushToast(errorMessage(err, copy.PlayPage.drawOfferFailed), 'error')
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
      ? copy.PlayPage.played(lastMoveRecord.color, lastMoveRecord.san, viewState.statusText)
      : viewState.statusText

  return (
    <section className="play-page" aria-label={copy.PlayPage.playChess}>
      <div className="page-heading">
        <p className="section-label">{copy.presentation.yOURNEXTMOVE}</p>
        <h1>{copy.presentation.play2}</h1>
      </div>
      <div className="play-layout">
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {srText}
        </div>

        <div className="board-column">
          <div className="board-stage">
            <PlayBoard
              fen={viewState.fen}
              orientation={orientation}
              turnColor={viewState.turnColor}
              dests={viewState.dests}
              check={viewState.checkColor ?? false}
              lastMove={viewState.lastMove}
              lastMoveIdentity={
                mode === 'clone' && moves[viewState.activePly - 1]
                  ? moves[viewState.activePly - 1].color === playerColor
                    ? 'you'
                    : 'clone'
                  : undefined
              }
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
        </div>

        <aside className="play-sidebar">
          {storageError && (
            <p className="banner banner-warning" role="alert">
              {copy.storageUnavailable}
            </p>
          )}
          <div className="sidebar-head">
            <div>
              <p className="control-label">
                {mode === 'clone' ? copy.PlayPage.vsClone : copy.PlayPage.localBoard}
              </p>
              <h2 className="sidebar-status">
                {viewState.isViewingHistory ? copy.history : viewState.statusText}
              </h2>
            </div>
            <div className="sidebar-toolbar">
              <button
                type="button"
                className="icon-btn"
                onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                aria-label={
                  settings.soundEnabled ? copy.PlayPage.muteSound : copy.PlayPage.enableSound
                }
                title={copy.PlayPage.toggleMoveSounds}
              >
                <Icon name={settings.soundEnabled ? 'sound-on' : 'sound-off'} size={18} />
                <span>{settings.soundEnabled ? 'Sound on' : 'Sound off'}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOrientation((prev) => oppositeColor(prev))}
                aria-label={copy.PlayPage.flipBoard}
                title={copy.PlayPage.flipBoardF}
              >
                <Icon name="flip" size={18} />
                <span>{copy.presentation.flip}</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShortcutsOpen(true)}
                aria-label={copy.PlayPage.keyboardShortcuts}
                title={copy.PlayPage.keyboardShortcuts2}
              >
                <Icon name="help" size={18} />
                <span>{copy.presentation.shortcuts}</span>
              </button>
            </div>
          </div>

          <PlayerCard
            color={topColor}
            identity={mode === 'clone' ? (topColor === playerColor ? 'you' : 'clone') : undefined}
            name={
              mode === 'clone' && topColor !== playerColor
                ? `${username || 'Base opponent'} (${selectedVersion})`
                : topColor === 'white'
                  ? copy.gameLogic.white
                  : copy.gameLogic.black
            }
            subtitle={
              mode === 'clone' && topColor !== playerColor
                ? copy.PlayPage.band(ratingBand)
                : copy.PlayPage.human
            }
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
          <PlayerCard
            color={bottomColor}
            identity={
              mode === 'clone' ? (bottomColor === playerColor ? 'you' : 'clone') : undefined
            }
            name={
              mode === 'clone' && bottomColor !== playerColor
                ? `${username || 'Base opponent'} (${selectedVersion})`
                : bottomColor === 'white'
                  ? copy.gameLogic.white
                  : copy.gameLogic.black
            }
            subtitle={
              mode === 'clone' && bottomColor !== playerColor
                ? copy.PlayPage.band(ratingBand)
                : copy.PlayPage.human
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

          <div className="clone-controls">
            <div>
              <label htmlFor="play-mode" className="control-label">
                {copy.PlayPage.opponent}
              </label>
              <select
                id="play-mode"
                className="select"
                value={mode}
                onChange={(e) => resetGame(e.target.value as PlayMode, playerColor)}
              >
                <option value="local">{copy.PlayPage.local2Player}</option>
                <option value="clone">
                  {username ? copy.PlayPage.yourClone : copy.PlayPage.genericClone}
                  {selectedVersion}
                  {copy.PlayPage.text}
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="rating-band" className="control-label">
                {copy.PlayPage.cloneBand}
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
                    {copy.PlayPage.text2}
                    {band}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'clone' && (
            <div className="clone-version-control">
              <CloneVersionPicker locked={moves.length > 0 && !viewState.liveResult} />
            </div>
          )}

          {viewState.isViewingHistory && (
            <div className="banner banner-info" style={{ borderRadius: 0 }}>
              <span>
                {copy.PlayPage.viewingMove}
                <strong className="tabular-nums">{viewState.activePly}</strong> {copy.PlayPage.of}{' '}
                <strong className="tabular-nums">{moves.length}</strong>
              </span>
              <button type="button" className="btn btn-secondary" onClick={() => setViewPly(null)}>
                {copy.returnLive}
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
                {copy.PlayPage.retry}
              </button>
            </div>
          )}

          <MoveList moves={moves} activePly={viewState.activePly} onSelectPly={handleSelectPly} />

          <div className="sidebar-actions">
            <button
              type="button"
              className={viewState.liveResult ? 'btn btn-primary' : 'btn btn-secondary'}
              onClick={() => resetGame()}
            >
              <Icon name="plus" size={16} />
              <span>{copy.newGame}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={
                viewState.isViewingHistory ||
                viewState.liveResult !== null ||
                moves.length === 0 ||
                drawPending
              }
              onClick={() => void handleOfferDraw()}
            >
              {drawPending ? copy.PlayPage.offeringDraw : copy.offerDraw}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={
                viewState.isViewingHistory || viewState.liveResult !== null || moves.length === 0
              }
              onClick={() => setConfirmResignOpen(true)}
            >
              <Icon name="flag" size={16} />
              <span>{copy.PlayPage.resign}</span>
            </button>
          </div>
        </aside>

        <DialogNavigation
          open={pendingPromotion !== null}
          onClose={() => setPendingPromotion(null)}
        />
        <ConfirmDialog
          open={confirmResignOpen}
          title={copy.PlayPage.resignThisGame}
          description={copy.PlayPage.thisWillEndTheCurrentGameAnd}
          confirmLabel={copy.PlayPage.resign}
          destructive
          onConfirm={() => {
            setResignedBy(mode === 'clone' ? playerColor : liveTurn)
            setConfirmResignOpen(false)
          }}
          onCancel={() => setConfirmResignOpen(false)}
        />

        <ConfirmDialog
          open={pendingConfirm !== null}
          title={copy.PlayPage.confirmMove}
          description={
            pendingConfirm ? copy.PlayPage.playTo(pendingConfirm.from, pendingConfirm.to) : ''
          }
          confirmLabel={copy.PlayPage.confirm}
          onConfirm={() => {
            if (pendingConfirm) commitMove(pendingConfirm.from, pendingConfirm.to)
            setPendingConfirm(null)
          }}
          onCancel={() => setPendingConfirm(null)}
        />

        <GameOverDialog
          result={viewState.liveResult}
          open={gameOverOpen}
          onReview={() => navigate(routes.review.path, { state: { moves } })}
          onNewGame={() => resetGame()}
          onClose={() => setGameOverDismissed(true)}
        />

        <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </section>
  )
}
