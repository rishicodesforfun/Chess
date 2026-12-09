import type { Dests, Key } from '@lichess-org/chessground/types'
import { Chess, type Move, type Square } from 'chess.js'
import type { Color, GameResult, MoveRecord, PromotionPiece } from '../types'

export const INITIAL_FEN = new Chess().fen()

export function chessTurnToColor(turn: 'w' | 'b'): Color {
  return turn === 'w' ? 'white' : 'black'
}

export function oppositeColor(color: Color): Color {
  return color === 'white' ? 'black' : 'white'
}

export function createChessAt(initialFen: string, moves: readonly MoveRecord[]): Chess {
  const chess = new Chess(initialFen)
  for (const move of moves) {
    chess.move({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    })
  }
  return chess
}

export function getLegalDests(chess: Chess): Dests {
  const dests: Dests = new Map()
  const legalMoves = chess.moves({ verbose: true })
  for (const move of legalMoves) {
    const from = move.from as Key
    const to = move.to as Key
    const existing = dests.get(from)
    if (existing) {
      existing.push(to)
    } else {
      dests.set(from, [to])
    }
  }
  return dests
}

export function isPromotionMove(chess: Chess, from: Key, to: Key): boolean {
  const legalMoves = chess.moves({ verbose: true, square: from as Square })
  return legalMoves.some((move) => move.to === to && move.isPromotion())
}

function toMoveRecord(move: Move, ply: number): MoveRecord {
  const promotion =
    move.promotion === 'q' ||
    move.promotion === 'r' ||
    move.promotion === 'b' ||
    move.promotion === 'n'
      ? move.promotion
      : undefined

  return {
    ply,
    san: move.san,
    uci: move.lan,
    from: move.from as Key,
    to: move.to as Key,
    color: chessTurnToColor(move.color),
    fen: move.after,
    promotion,
  }
}

export function applyMove(
  initialFen: string,
  moves: readonly MoveRecord[],
  moveInput: { from: Key; to: Key; promotion?: PromotionPiece },
): MoveRecord | null {
  const chess = createChessAt(initialFen, moves)
  try {
    const played = chess.move({
      from: moveInput.from,
      to: moveInput.to,
      promotion: moveInput.promotion,
    })
    return toMoveRecord(played, moves.length + 1)
  } catch {
    return null
  }
}

export function applyUciOrSanMove(
  initialFen: string,
  moves: readonly MoveRecord[],
  moveStr: string,
): MoveRecord | null {
  const trimmed = moveStr.trim()
  if (!trimmed) return null

  const chess = createChessAt(initialFen, moves)
  const uciMatch = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(trimmed)
  try {
    const played = uciMatch
      ? chess.move({
          from: uciMatch[1].toLowerCase(),
          to: uciMatch[2].toLowerCase(),
          promotion: uciMatch[3]?.toLowerCase() as PromotionPiece | undefined,
        })
      : chess.move(trimmed)
    return toMoveRecord(played, moves.length + 1)
  } catch {
    return null
  }
}

export function getGameResult(chess: Chess, resignedBy: Color | null): GameResult | null {
  if (resignedBy) {
    const winner = oppositeColor(resignedBy)
    const winnerLabel = winner === 'white' ? 'White' : 'Black'
    return {
      winner,
      reason: 'resignation',
      label: `${winnerLabel} wins by resignation`,
    }
  }

  if (chess.isCheckmate()) {
    const winner = oppositeColor(chessTurnToColor(chess.turn()))
    const winnerLabel = winner === 'white' ? 'White' : 'Black'
    return {
      winner,
      reason: 'checkmate',
      label: `Checkmate — ${winnerLabel} wins`,
    }
  }

  if (chess.isStalemate()) {
    return {
      winner: 'draw',
      reason: 'stalemate',
      label: 'Draw by stalemate',
    }
  }

  if (chess.isThreefoldRepetition()) {
    return {
      winner: 'draw',
      reason: 'threefold_repetition',
      label: 'Draw by threefold repetition',
    }
  }

  if (chess.isInsufficientMaterial()) {
    return {
      winner: 'draw',
      reason: 'insufficient_material',
      label: 'Draw by insufficient material',
    }
  }

  if (chess.isDrawByFiftyMoves()) {
    return {
      winner: 'draw',
      reason: 'fifty_move_rule',
      label: 'Draw by 50-move rule',
    }
  }

  if (chess.isDraw()) {
    return {
      winner: 'draw',
      reason: 'draw',
      label: 'Draw',
    }
  }

  return null
}

export function getStatusText(chess: Chess, result: GameResult | null): string {
  if (result) return result.label
  const side = chess.turn() === 'w' ? 'White' : 'Black'
  return `${side} to move${chess.inCheck() ? ' — check' : ''}`
}

export function clampViewPly(targetPly: number, totalMoves: number): number | null {
  if (totalMoves <= 0 || targetPly >= totalMoves) return null
  if (targetPly <= 0) return 0
  return targetPly
}

export interface BoardViewState {
  fen: string
  turnColor: Color
  checkColor: Color | undefined
  lastMove: [Key, Key] | undefined
  dests: Dests
  activePly: number
  isViewingHistory: boolean
  liveResult: GameResult | null
  statusText: string
}

export function getBoardViewState(
  initialFen: string,
  moves: readonly MoveRecord[],
  viewPly: number | null,
  resignedBy: Color | null,
): BoardViewState {
  const liveChess = createChessAt(initialFen, moves)
  const liveResult = getGameResult(liveChess, resignedBy)
  const activePly = viewPly === null ? moves.length : Math.max(0, Math.min(viewPly, moves.length))
  const isViewingHistory = activePly < moves.length

  const displayChess = isViewingHistory
    ? createChessAt(initialFen, moves.slice(0, activePly))
    : liveChess

  const turnColor = chessTurnToColor(displayChess.turn())
  const checkColor = displayChess.inCheck() ? turnColor : undefined
  const lastMoveRecord = activePly > 0 ? moves[activePly - 1] : undefined
  const lastMove: [Key, Key] | undefined = lastMoveRecord
    ? [lastMoveRecord.from, lastMoveRecord.to]
    : undefined

  const canMove = !isViewingHistory && liveResult === null
  const dests = canMove ? getLegalDests(liveChess) : new Map<Key, Key[]>()

  return {
    fen: displayChess.fen(),
    turnColor,
    checkColor,
    lastMove,
    dests,
    activePly,
    isViewingHistory,
    liveResult,
    statusText: getStatusText(liveChess, liveResult),
  }
}
