import { describe, expect, it } from 'vitest'
import type { MoveRecord } from '../../types'
import {
  INITIAL_FEN,
  applyMove,
  applyUciOrSanMove,
  clampViewPly,
  createChessAt,
  getBoardViewState,
  getMaterialBalance,
  isPromotionMove,
} from './gameLogic'

function playMoves(sans: string[], startFen = INITIAL_FEN): MoveRecord[] {
  const list: MoveRecord[] = []
  for (const san of sans) {
    const next = applyUciOrSanMove(startFen, list, san)
    if (!next) throw new Error(`Illegal test move "${san}"`)
    list.push(next)
  }
  return list
}

describe('Play game logic', () => {
  it('handles promotion detection and underpromotion', () => {
    const fen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1'
    const chess = createChessAt(fen, [])
    expect(isPromotionMove(chess, 'a7', 'a8')).toBe(true)
    expect(isPromotionMove(chess, 'e1', 'e2')).toBe(false)

    const knightPromo = applyMove(fen, [], { from: 'a7', to: 'a8', promotion: 'n' })
    expect(knightPromo?.san).toBe('a8=N')
    expect(knightPromo?.promotion).toBe('n')
  })

  it('detects checkmate, stalemate, threefold repetition, insufficient material, and resignation', () => {
    const mateMoves = playMoves(['f3', 'e5', 'g4', 'Qh4'])
    expect(getBoardViewState(INITIAL_FEN, mateMoves, null, null).liveResult).toMatchObject({
      winner: 'black',
      reason: 'checkmate',
    })

    const staleFen = '7k/5Q2/8/6K1/8/8/8/8 w - - 0 1'
    const staleMoves = playMoves(['Kg6'], staleFen)
    expect(getBoardViewState(staleFen, staleMoves, null, null).liveResult?.reason).toBe('stalemate')

    const repMoves = playMoves(['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'])
    expect(getBoardViewState(INITIAL_FEN, repMoves, null, null).liveResult?.reason).toBe(
      'threefold_repetition',
    )

    expect(
      getBoardViewState('4k3/8/8/8/8/8/8/4K3 w - - 0 1', [], null, null).liveResult?.reason,
    ).toBe('insufficient_material')

    expect(getBoardViewState(INITIAL_FEN, [], null, 'white').liveResult).toMatchObject({
      winner: 'black',
      reason: 'resignation',
    })
  })

  it('tracks captured pieces and material advantage', () => {
    const moves = playMoves(['e4', 'd5', 'exd5'])
    const balance = getMaterialBalance(moves)
    expect(balance.capturedByWhite).toEqual(['p'])
    expect(balance.capturedByBlack).toEqual([])
    expect(balance.whiteAdvantage).toBe(1)
  })

  it('navigates move list without losing live game state', () => {
    const moves = playMoves(['e4', 'e5', 'Nf3'])
    const past = getBoardViewState(INITIAL_FEN, moves, 1, null)

    expect(past.isViewingHistory).toBe(true)
    expect(past.activePly).toBe(1)
    expect(past.lastMove).toEqual(['e2', 'e4'])
    expect(past.dests.size).toBe(0)

    expect(clampViewPly(-5, 3)).toBe(0)
    expect(clampViewPly(3, 3)).toBeNull()
    expect(clampViewPly(2, 3)).toBe(2)

    const live = getBoardViewState(INITIAL_FEN, moves, null, null)
    expect(live.isViewingHistory).toBe(false)
    expect(live.dests.size).toBeGreaterThan(0)
  })
})
