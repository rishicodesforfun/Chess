import { DialogNavigation } from '../../components/ConfirmDialog'
import { copy } from '../../content/copy'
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
  return (
    <>
    <DialogNavigation open={open && result !== null} onClose={onClose} />
    {open && result && <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="modal-card">
        <h2 id="gameover-title" className="modal-title">
          {copy.GameOverDialog.gameOver}</h2>
        <p style={{ margin: 0, fontSize: 'var(--text-base)' }}>{result.label}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {copy.GameOverDialog.inspectBoard}</button>
          <button type="button" className="btn btn-secondary" onClick={onReview}>
            {copy.GameOverDialog.reviewThisGame}</button>
          <button type="button" className="btn btn-primary" onClick={onNewGame}>
            {copy.GameOverDialog.newGame}</button>
        </div>
      </div>
    </div>}
    </>
  )
}
