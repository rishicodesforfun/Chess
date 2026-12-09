import type { RatingBand } from './chess'

export interface OpponentMoveRequest {
  fen: string
  username?: string
  version?: string
  ratingBand?: RatingBand
}

export interface OpponentMoveResponse {
  move: string
  from?: string
  to?: string
  promotion?: 'q' | 'r' | 'b' | 'n'
  fen?: string
}

export interface DrawOfferResponse {
  accepted: boolean
  message: string
}

export type CloneStage = 'fetching_games' | 'analysing' | 'training' | 'ready' | 'failed'

export interface FunFact {
  id: string
  label: string
  value: string
  detail?: string
}

export interface CloneJobStatus {
  jobId: string
  username: string
  stage: CloneStage
  percent: number
  message: string
  error?: string
  facts: FunFact[]
}

export interface OpeningStat {
  eco: string
  name: string
  color: 'white' | 'black'
  games: number
  wins: number
  draws: number
  losses: number
  lossRate: number
  lossDelta: number
}

export interface TerminationBreakdown {
  timeForfeit: number
  timeForfeitFinePosition: number
  timeForfeitBadPosition: number
  checkmate: number
  resignation: number
  other: number
}

export interface BlunderExample {
  gameId: string
  moveNumber: number
  fen: string
  playedMove: string
  bestMove: string
  winDropPct: number
  phase: 'opening' | 'middlegame' | 'endgame'
  timeLeftSec?: number
}

export interface BlunderPattern {
  id: string
  label: string
  description: string
  gameCount: number
  earlySignal: boolean
  byPhase: {
    opening: number
    middlegame: number
    endgame: number
  }
  examples: BlunderExample[]
}

export interface PlayerStatsResponse {
  username: string
  totalGames: number
  overallLossRate: number
  facts: FunFact[]
  openings: OpeningStat[]
  losses: TerminationBreakdown
  blunders: BlunderPattern[]
}

export interface CloneVersionInfo {
  version: string
  createdAt: string
  gamesUsed: number
  baselineAccuracy: number
  fineTunedAccuracy: number
  blunderRatePerGame?: number
  topOpeningShift?: string
  earlySignal: boolean
}

export interface VersionsResponse {
  username: string
  newGamesSinceLastTrain: number
  versions: CloneVersionInfo[]
}

export interface ExportedClonePayload {
  formatVersion: 1
  username: string
  version: string
  exportedAt: string
  metadata: CloneVersionInfo
}
