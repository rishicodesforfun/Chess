import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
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
      aria-label={copy.ReviewPage.gameReview}
    >
      <p className="banner banner-info">{copy.reviewNote}</p>
      {passedMoves.length === 0 && <p>{copy.reviewEmpty}</p>}
      <div className="review-layout">
        <div style={{ width: '100%' }}>
          <MiniBoard
            fen={viewState.fen}
            label={copy.ReviewPage.gameReviewBoardAtMove(viewState.activePly)}
          />
        </div>

        <aside
          className="card"
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
        >
          <h1 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>{copy.ReviewPage.gameReview2}</h1>

          <MoveList
            moves={passedMoves}
            activePly={viewState.activePly}
            onSelectPly={(ply) => setViewPly(clampViewPly(ply, passedMoves.length))}
          />

          <Link className="btn btn-primary" to={routes.analysis.path}>
            {routes.analysis.label} <span className="tag">{copy.soon}</span>
          </Link>
        </aside>
      </div>
    </section>
  )
}
