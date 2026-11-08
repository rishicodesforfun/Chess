import { Chess } from 'chess.js'
import { useCallback, useMemo, useState } from 'react'
import { ChessBoard } from './ChessBoard'

type Orientation = 'white' | 'black'

const initialFen = new Chess().fen()

export function App() {
  const [fen, setFen] = useState(initialFen)
  const [orientation, setOrientation] = useState<Orientation>('white')
  const [moves, setMoves] = useState<string[]>([])

  const game = useMemo(() => new Chess(fen), [fen])
  const status = game.isCheckmate()
    ? `Checkmate — ${game.turn() === 'w' ? 'Black' : 'White'} wins`
    : game.isDraw()
      ? 'Draw'
      : `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.inCheck() ? ' — check' : ''}`

  const makeMove = useCallback((from: string, to: string) => {
    const next = new Chess(fen)
    try {
      const move = next.move({ from, to, promotion: 'q' })
      setFen(next.fen())
      setMoves((current) => [...current, move.san])
      return true
    } catch {
      return false
    }
  }, [fen])

  function resetGame() {
    setFen(initialFen)
    setMoves([])
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Chess Engine home">chess<span>engine</span></a>
        <span className="mode">Local game</span>
      </header>

      <section className="game-layout" aria-label="Chess game">
        <div className="board-column">
          <div className="player-label"><span className="piece-dot black" />Black <span className="clock">∞</span></div>
          <ChessBoard fen={fen} orientation={orientation} onMove={makeMove} />
          <div className="player-label"><span className="piece-dot white" />White <span className="clock">∞</span></div>
        </div>

        <aside className="game-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Engine playground</p>
              <h1>{status}</h1>
            </div>
            <button className="icon-button" onClick={() => setOrientation((side) => side === 'white' ? 'black' : 'white')} aria-label="Flip board">↻</button>
          </div>

          <ol className="move-list" aria-label="Move history">
            {moves.length === 0 ? <li className="empty-moves">Make the first move.</li> : moves.map((move, index) => (
              <li key={`${move}-${index}`}><span>{Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '…'}</span>{move}</li>
            ))}
          </ol>

          <div className="panel-actions">
            <button className="primary-button" onClick={resetGame}>New game</button>
            <button className="secondary-button" onClick={() => setOrientation((side) => side === 'white' ? 'black' : 'white')}>Flip board</button>
          </div>
        </aside>
      </section>
    </main>
  )
}
