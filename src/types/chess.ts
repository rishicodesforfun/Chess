import type { Key } from '@lichess-org/chessground/types'

export type Color = 'white' | 'black'
export type Orientation = Color
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q'
export type ThemePreference = 'system' | 'dark' | 'light'
export type BoardTheme = 'brown' | 'green' | 'blue' | 'ic'
export type PieceSet = 'cburnett' | 'merida' | 'alpha'
export type AnimationSpeed = 'fast' | 'normal' | 'off'
export type SitePlatform = 'lichess' | 'chesscom'
export type PlayMode = 'local' | 'clone'

export type RatingBand = '1100' | '1300' | '1500' | '1700' | '1900'

export type GameEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'threefold_repetition'
  | 'insufficient_material'
  | 'fifty_move_rule'
  | 'draw'
  | 'draw_agreement'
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
  captured?: PieceType
  isCheck?: boolean
}

export interface MaterialBalance {
  capturedByWhite: PieceType[]
  capturedByBlack: PieceType[]
  whiteAdvantage: number
}

export interface PendingPromotion {
  from: Key
  to: Key
  color: Color
}

export interface UserSettings {
  theme: ThemePreference
  boardTheme: BoardTheme
  pieceSet: PieceSet
  soundEnabled: boolean
  confirmMoves: boolean
  showCoordinates: boolean
  animationSpeed: AnimationSpeed
  reducedMotion: boolean
}
