import type {
  CloneJobStatus,
  DrawOfferResponse,
  OpponentMoveResponse,
  PlayerStatsResponse,
  VersionsResponse,
} from '../types'

export const MOCK_STATS: PlayerStatsResponse = {
  username: 'demo_player',
  totalGames: 412,
  overallLossRate: 0.44,
  facts: [
    { id: 'games', label: 'Rated games cached', value: '412' },
    {
      id: 'opening',
      label: 'Most played opening',
      value: 'Italian Game',
      detail: '64 games as White & Black',
    },
    {
      id: 'top_win',
      label: 'Highest-rated opponent beaten',
      value: '1742',
      detail: 'Blitz · Lichess',
    },
    { id: 'streak', label: 'Longest win streak', value: '7 games' },
  ],
  openings: [
    {
      eco: 'C50',
      name: 'Italian Game',
      color: 'white',
      games: 48,
      wins: 25,
      draws: 4,
      losses: 19,
      lossRate: 0.396,
      lossDelta: -0.044,
    },
    {
      eco: 'B20',
      name: 'Sicilian Defense',
      color: 'black',
      games: 39,
      wins: 14,
      draws: 3,
      losses: 22,
      lossRate: 0.564,
      lossDelta: 0.124,
    },
    {
      eco: 'D02',
      name: 'London System',
      color: 'white',
      games: 24,
      wins: 13,
      draws: 2,
      losses: 9,
      lossRate: 0.375,
      lossDelta: -0.065,
    },
    {
      eco: 'C00',
      name: 'French Defense',
      color: 'black',
      games: 16,
      wins: 5,
      draws: 1,
      losses: 10,
      lossRate: 0.625,
      lossDelta: 0.185,
    },
  ],
  losses: {
    timeForfeit: 41,
    timeForfeitFinePosition: 18,
    timeForfeitBadPosition: 23,
    checkmate: 52,
    resignation: 84,
    other: 4,
  },
  blunders: [
    {
      id: 'hung_piece',
      label: 'Hung piece',
      description: 'Left an undefended minor piece or queen en prise.',
      gameCount: 19,
      earlySignal: false,
      byPhase: { opening: 2, middlegame: 13, endgame: 4 },
      examples: [
        {
          gameId: 'demo-g1',
          moveNumber: 14,
          fen: 'r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 4 7',
          playedMove: 'Bg5',
          bestMove: 'Be3',
          winDropPct: 22.4,
          phase: 'middlegame',
          timeLeftSec: 84,
        },
      ],
    },
    {
      id: 'fork',
      label: 'Allowed knight fork',
      description: 'Missed a royal or rook-queen fork on the next reply.',
      gameCount: 6,
      earlySignal: true,
      byPhase: { opening: 1, middlegame: 4, endgame: 1 },
      examples: [
        {
          gameId: 'demo-g2',
          moveNumber: 21,
          fen: 'r2q1rk1/ppp2ppp/2n5/3np3/2B5/2P2N2/PP3PPP/R1BQ1RK1 b - - 0 11',
          playedMove: 'Re8',
          bestMove: 'Nb6',
          winDropPct: 27.1,
          phase: 'middlegame',
          timeLeftSec: 42,
        },
      ],
    },
  ],
}

export const MOCK_VERSIONS: VersionsResponse = {
  username: 'demo_player',
  newGamesSinceLastTrain: 118,
  versions: [
    {
      version: 'v1',
      createdAt: '2026-11-10T18:20:00Z',
      gamesUsed: 294,
      baselineAccuracy: 48.2,
      fineTunedAccuracy: 53.9,
      blunderRatePerGame: 1.42,
      topOpeningShift: 'Italian Game (+4.1% match)',
      earlySignal: false,
    },
    {
      version: 'v2',
      createdAt: '2026-12-01T14:05:00Z',
      gamesUsed: 412,
      baselineAccuracy: 48.2,
      fineTunedAccuracy: 56.4,
      blunderRatePerGame: 1.19,
      topOpeningShift: 'Sicilian Defense (+6.3% match)',
      earlySignal: true,
    },
  ],
}

export function getMockJobStatus(username: string, stepIndex: number): CloneJobStatus {
  const stages: CloneJobStatus['stage'][] = ['fetching_games', 'analysing', 'training', 'ready']
  const clamped = Math.max(0, Math.min(stepIndex, stages.length - 1))
  const percents = [25, 55, 82, 100]
  const messages = [
    'Streaming rated games from Lichess…',
    'Computing opening & time-loss summaries…',
    'Fine-tuning final policy layers on cached features…',
    'Clone v1 is ready to play.',
  ]

  return {
    jobId: 'demo-job-1',
    username,
    stage: stages[clamped],
    percent: percents[clamped],
    message: messages[clamped],
    facts: MOCK_STATS.facts,
  }
}

export function getMockOpponentMove(fen: string): OpponentMoveResponse {
  // Deterministic fallback is handled in tests; in demo mode we simply return a valid reply
  // from chess.js if needed — or let PlayPage handle mock move selection cleanly.
  return {
    move: fen.includes(' b ') ? 'e7e5' : 'e2e4',
  }
}

export function getMockDrawOffer(): DrawOfferResponse {
  return {
    accepted: false,
    message: 'Clone declined the draw offer (wants to play on).',
  }
}
