import type { Key } from '@lichess-org/chessground/types'

export type Color = 'white' | 'black'
export type Orientation = Color
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'
export type GameMode = 'local' | 'engine'

export type GameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'threefold_repetition'
  | 'insufficient_material'
  | 'fifty_move_rule'
  | 'draw'
  | 'resignation'

export interface GameResult {
  winner: Color | 'draw'
  reason: GameEndReason
  label: string
}

export interface MoveRecord {
  ply: number
  san: string
  uci: string
  from: Key
  to: Key
  color: Color
  fen: string
  promotion?: PromotionPiece
}

export interface Game {
  id?: string
  initialFen: string
  moves: MoveRecord[]
  mode: GameMode
  playerColor: Color
  resignedBy: Color | null
  result: GameResult | null
}

export interface PendingPromotion {
  from: Key
  to: Key
  color: Color
}

export interface OpponentMoveRequest {
  fen: string
}

export interface OpponentMoveResponse {
  move: string
  from?: string
  to?: string
  promotion?: PromotionPiece
  fen?: string
}
