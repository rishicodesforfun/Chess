import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { MiniBoard } from '../../components/MiniBoard'
import type { MoveRecord } from '../../types'
import { MoveList } from '../play/MoveList'
import { INITIAL_FEN, clampViewPly, getBoardViewState } from '../play/gameLogic'
import './review.css'

export function ReviewPage() {
  const location = useLocation()
  const passedMoves = useMemo(
    () => (location.state as { moves?: MoveRecord[] } | null)?.moves ?? [],
    [location.state],
  )
  const [viewPly, setViewPly] = useState<number | null>(
    passedMoves.length > 0 ? passedMoves.length : null,
  )

  const viewState = useMemo(
    () => getBoardViewState(INITIAL_FEN, passedMoves, viewPly, null),
    [passedMoves, viewPly],
  )

  return (
    <section
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}
      aria-label="Game review"
    >
      <div className="banner banner-info">
        <span>
          <strong>Layout preview:</strong> Stockfish move-by-move evaluations, quality markers, and
          eval graph connect in Day 8.
        </span>
        <Link to="/play" className="btn btn-secondary">
          Back to Play
        </Link>
      </div>

      <div className="review-layout">
        <div
          className="eval-bar"
          role="img"
          aria-label="Evaluation bar placeholder (50% equal)"
          title="Evaluation bar (connects in Day 8)"
        >
          <div className="eval-bar-white" style={{ height: '50%' }} />
        </div>

        <div style={{ width: '100%' }}>
          <MiniBoard
            fen={viewState.fen}
            label={`Game review board at move ${viewState.activePly}`}
          />
        </div>

        <aside
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <h1 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Game Review</h1>

          <div className="review-markers" aria-label="Move quality legend">
            <span className="tag">Inaccuracy (-5%)</span>
            <span className="tag tag-warning">Mistake (-10%)</span>
            <span
              className="tag"
              style={{ color: 'var(--status-danger)', borderColor: 'var(--status-danger)' }}
            >
              Blunder (-20%)
            </span>
          </div>

          <MoveList
            moves={passedMoves}
            activePly={viewState.activePly}
            onSelectPly={(ply) => setViewPly(clampViewPly(ply, passedMoves.length))}
          />

          <div>
            <div className="control-label">Evaluation across game</div>
            <svg
              className="eval-graph"
              viewBox="0 0 320 90"
              role="img"
              aria-label="Evaluation graph placeholder"
            >
              <line
                x1="0"
                y1="45"
                x2="320"
                y2="45"
                stroke="var(--border-strong)"
                strokeDasharray="4 4"
              />
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                points="0,45 80,45 160,45 240,45 320,45"
              />
            </svg>
          </div>
        </aside>
      </div>
    </section>
  )
}
