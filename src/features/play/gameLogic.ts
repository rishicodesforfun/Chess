import { copy } from '../../content/copy'
import type { Dests, Key } from '@lichess-org/chessground/types'
import { Chess, type Move, type Square } from 'chess.js'
import type {
  Color,
  GameResult,
  MaterialBalance,
  MoveRecord,
  PieceType,
  PromotionPiece,
} from '../../types'

export const INITIAL_FEN = new Chess().fen()

const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
}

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
  for (const move of chess.moves({ verbose: true })) {
    const from = move.from as Key
    const to = move.to as Key
    const targets = dests.get(from)
    if (targets) targets.push(to)
    else dests.set(from, [to])
  }
  return dests
}

export function isPromotionMove(chess: Chess, from: Key, to: Key): boolean {
  const legal = chess.moves({ verbose: true, square: from as Square })
  return legal.some((m) => m.to === to && m.isPromotion())
}

function toPromotion(val: unknown): PromotionPiece | undefined {
  return val === 'q' || val === 'r' || val === 'b' || val === 'n' ? val : undefined
}

function toPieceType(val: unknown): PieceType | undefined {
  return val === 'p' || val === 'n' || val === 'b' || val === 'r' || val === 'q' ? val : undefined
}

function toMoveRecord(move: Move, ply: number, isCheck: boolean): MoveRecord {
  return {
    ply,
    san: move.san,
    uci: move.lan,
    from: move.from as Key,
    to: move.to as Key,
    color: chessTurnToColor(move.color),
    fen: move.after,
    promotion: toPromotion(move.promotion),
    captured: toPieceType(move.captured),
    isCheck,
  }
}

export function applyMove(
  initialFen: string,
  moves: readonly MoveRecord[],
  input: { from: Key; to: Key; promotion?: PromotionPiece },
): MoveRecord | null {
  const chess = createChessAt(initialFen, moves)
  try {
    const played = chess.move({
      from: input.from,
      to: input.to,
      promotion: input.promotion,
    })
    return toMoveRecord(played, moves.length + 1, chess.inCheck())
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
          promotion: toPromotion(uciMatch[3]?.toLowerCase()),
        })
      : chess.move(trimmed)
    return toMoveRecord(played, moves.length + 1, chess.inCheck())
  } catch {
    return null
  }
}

export function pickDemoLegalMove(
  initialFen: string,
  moves: readonly MoveRecord[],
): MoveRecord | null {
  const chess = createChessAt(initialFen, moves)
  const legal = chess.moves({ verbose: true })
  if (legal.length === 0) return null
  const choice = legal[Math.floor(Math.random() * legal.length)]
  return applyMove(initialFen, moves, {
    from: choice.from as Key,
    to: choice.to as Key,
    promotion: toPromotion(choice.promotion),
  })
}

export function getMaterialBalance(moves: readonly MoveRecord[]): MaterialBalance {
  const capturedByWhite: PieceType[] = []
  const capturedByBlack: PieceType[] = []
  let whiteScore = 0
  let blackScore = 0

  for (const move of moves) {
    if (!move.captured) continue
    if (move.color === 'white') {
      capturedByWhite.push(move.captured)
      whiteScore += PIECE_VALUES[move.captured]
    } else {
      capturedByBlack.push(move.captured)
      blackScore += PIECE_VALUES[move.captured]
    }
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteScore - blackScore,
  }
}

export function getGameResult(
  chess: Chess,
  resignedBy: Color | null,
  agreedDraw = false,
): GameResult | null {
  if (resignedBy) {
    const winner = oppositeColor(resignedBy)
    return {
      winner,
      reason: 'resignation',
      label: copy.gameLogic.winsByResignation(winner === 'white' ? copy.gameLogic.white : copy.gameLogic.black),
    }
  }
  if (agreedDraw) {
    return {
      winner: 'draw',
      reason: 'draw_agreement',
      label: copy.gameLogic.drawByAgreement,
    }
  }
  if (chess.isCheckmate()) {
    const winner = oppositeColor(chessTurnToColor(chess.turn()))
    return {
      winner,
      reason: 'checkmate',
      label: copy.gameLogic.checkmateWins(winner === 'white' ? copy.gameLogic.white : copy.gameLogic.black),
    }
  }
  if (chess.isStalemate()) {
    return { winner: 'draw', reason: 'stalemate', label: copy.gameLogic.drawByStalemate }
  }
  if (chess.isThreefoldRepetition()) {
    return {
      winner: 'draw',
      reason: 'threefold_repetition',
      label: copy.gameLogic.drawByThreefoldRepetition,
    }
  }
  if (chess.isInsufficientMaterial()) {
    return {
      winner: 'draw',
      reason: 'insufficient_material',
      label: copy.gameLogic.drawByInsufficientMaterial,
    }
  }
  if (chess.isDrawByFiftyMoves()) {
    return { winner: 'draw', reason: 'fifty_move_rule', label: copy.gameLogic.drawBy50MoveRule }
  }
  if (chess.isDraw()) {
    return { winner: 'draw', reason: 'draw', label: copy.gameLogic.draw }
  }
  return null
}

export function getStatusText(chess: Chess, result: GameResult | null): string {
  if (result) return result.label
  const side = chess.turn() === 'w' ? copy.gameLogic.white : copy.gameLogic.black
  return copy.gameLogic.toMove(side, chess.inCheck() ? ' — check' : '')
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
  material: MaterialBalance
}

export function getBoardViewState(
  initialFen: string,
  moves: readonly MoveRecord[],
  viewPly: number | null,
  resignedBy: Color | null,
  agreedDraw = false,
): BoardViewState {
  const liveChess = createChessAt(initialFen, moves)
  const liveResult = getGameResult(liveChess, resignedBy, agreedDraw)
  const activePly = viewPly === null ? moves.length : Math.max(0, Math.min(viewPly, moves.length))
  const isViewingHistory = activePly < moves.length
  const visibleMoves = isViewingHistory ? moves.slice(0, activePly) : moves
  const displayChess = isViewingHistory ? createChessAt(initialFen, visibleMoves) : liveChess

  const turnColor = chessTurnToColor(displayChess.turn())
  const checkColor = displayChess.inCheck() ? turnColor : undefined
  const lastRecord = activePly > 0 ? moves[activePly - 1] : undefined
  const lastMove: [Key, Key] | undefined = lastRecord ? [lastRecord.from, lastRecord.to] : undefined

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
    material: getMaterialBalance(visibleMoves),
  }
}
