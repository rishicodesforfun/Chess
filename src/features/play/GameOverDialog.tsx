import type { GameResult } from '../../types'

interface GameOverDialogProps {
  result: GameResult | null
  open: boolean
  onReview: () => void
  onNewGame: () => void
  onClose: () => void
}

export function GameOverDialog({
  result,
  open,
  onReview,
  onNewGame,
  onClose,
}: GameOverDialogProps) {
  if (!open || !result) return null

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="modal-card">
        <h2 id="gameover-title" className="modal-title">
          Game Over
        </h2>
        <p style={{ margin: 0, fontSize: 'var(--text-base)' }}>{result.label}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Inspect board
          </button>
          <button type="button" className="btn btn-secondary" onClick={onReview}>
            Review this game
          </button>
          <button type="button" className="btn btn-primary" onClick={onNewGame}>
            New game
          </button>
        </div>
      </div>
    </div>
  )
}
