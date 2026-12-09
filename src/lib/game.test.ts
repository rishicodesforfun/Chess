import { describe, expect, it } from 'vitest'
import {
  INITIAL_FEN,
  applyMove,
  applyUciOrSanMove,
  clampViewPly,
  createChessAt,
  getBoardViewState,
  getLegalDests,
  isPromotionMove,
} from './game'
import type { MoveRecord } from '../types'

function playSanSequence(sans: string[], startFen = INITIAL_FEN): MoveRecord[] {
  const moves: MoveRecord[] = []
  for (const san of sans) {
    const next = applyUciOrSanMove(startFen, moves, san)
    if (!next) {
      throw new Error(`Expected legal move "${san}" at ply ${moves.length + 1}`)
    }
    moves.push(next)
  }
  return moves
}

describe('game state helpers', () => {
  it('computes 20 legal opening destinations from initial position', () => {
    const chess = createChessAt(INITIAL_FEN, [])
    const dests = getLegalDests(chess)
    let totalDests = 0
    for (const targets of dests.values()) {
      totalDests += targets.length
    }
    expect(totalDests).toBe(20)
    expect(dests.get('e2')).toEqual(expect.arrayContaining(['e3', 'e4']))
    expect(dests.get('e7')).toBeUndefined()
  })

  it('rejects illegal moves and supports castling and en passant', () => {
    expect(applyMove(INITIAL_FEN, [], { from: 'e2', to: 'e5' })).toBeNull()

    // En passant
    const epMoves = playSanSequence(['e4', 'a6', 'e5', 'd5'])
    const epCapture = applyMove(INITIAL_FEN, epMoves, { from: 'e5', to: 'd6' })
    expect(epCapture?.san).toBe('exd6')

    // Kingside castling
    const castleMoves = playSanSequence(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'])
    const castle = applyMove(INITIAL_FEN, castleMoves, { from: 'e1', to: 'g1' })
    expect(castle?.san).toBe('O-O')
  })

  it('detects promotions and supports underpromotion', () => {
    const promoFen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1'
    const chess = createChessAt(promoFen, [])
    expect(isPromotionMove(chess, 'a7', 'a8')).toBe(true)
    expect(isPromotionMove(chess, 'e1', 'e2')).toBe(false)

    const knightPromo = applyMove(promoFen, [], { from: 'a7', to: 'a8', promotion: 'n' })
    expect(knightPromo?.san).toBe('a8=N')
    expect(knightPromo?.promotion).toBe('n')
  })

  it('detects checkmate, stalemate, threefold repetition, insufficient material, and resignation', () => {
    // Fool's mate
    const checkmateMoves = playSanSequence(['f3', 'e5', 'g4', 'Qh4'])
    const mateState = getBoardViewState(INITIAL_FEN, checkmateMoves, null, null)
    expect(mateState.liveResult).toEqual({
      winner: 'black',
      reason: 'checkmate',
      label: 'Checkmate — Black wins',
    })
    expect(mateState.dests.size).toBe(0)

    // Stalemate after playing a move (Kg5 -> Kg6 traps Black king on h8 with no legal moves)
    const stalemateStart = '7k/5Q2/8/6K1/8/8/8/8 w - - 0 1'
    const stalemateMoves = playSanSequence(['Kg6'], stalemateStart)
    const stalemateState = getBoardViewState(stalemateStart, stalemateMoves, null, null)
    expect(stalemateState.liveResult?.reason).toBe('stalemate')

    // Threefold repetition
    const repMoves = playSanSequence(['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'])
    const repState = getBoardViewState(INITIAL_FEN, repMoves, null, null)
    expect(repState.liveResult?.reason).toBe('threefold_repetition')

    // Insufficient material (K vs K)
    const insufficient = getBoardViewState('4k3/8/8/8/8/8/8/4K3 w - - 0 1', [], null, null)
    expect(insufficient.liveResult?.reason).toBe('insufficient_material')

    // Resignation
    const resigned = getBoardViewState(INITIAL_FEN, [], null, 'white')
    expect(resigned.liveResult).toEqual({
      winner: 'black',
      reason: 'resignation',
      label: 'Black wins by resignation',
    })
  })

  it('supports viewing past moves without losing the live game', () => {
    const moves = playSanSequence(['e4', 'e5', 'Nf3'])
    const pastView = getBoardViewState(INITIAL_FEN, moves, 1, null)

    expect(pastView.isViewingHistory).toBe(true)
    expect(pastView.activePly).toBe(1)
    expect(pastView.lastMove).toEqual(['e2', 'e4'])
    expect(pastView.turnColor).toBe('black')
    expect(pastView.dests.size).toBe(0)

    expect(clampViewPly(-2, 3)).toBe(0)
    expect(clampViewPly(3, 3)).toBeNull()
    expect(clampViewPly(2, 3)).toBe(2)

    const liveView = getBoardViewState(INITIAL_FEN, moves, null, null)
    expect(liveView.isViewingHistory).toBe(false)
    expect(liveView.activePly).toBe(3)
    expect(liveView.lastMove).toEqual(['g1', 'f3'])
    expect(liveView.dests.size).toBeGreaterThan(0)
  })
})
