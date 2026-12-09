import { useEffect } from 'react'
import type { Color, PromotionPiece } from '../../types'

interface PromotionDialogProps {
  color: Color
  onSelect: (piece: PromotionPiece) => void
  onCancel: () => void
}

const OPTIONS: Array<{ piece: PromotionPiece; label: string; white: string; black: string }> = [
  { piece: 'q', label: 'Queen', white: '♕', black: '♛' },
  { piece: 'r', label: 'Rook', white: '♖', black: '♜' },
  { piece: 'b', label: 'Bishop', white: '♗', black: '♝' },
  { piece: 'n', label: 'Knight', white: '♘', black: '♞' },
]

export function PromotionDialog({ color, onSelect, onCancel }: PromotionDialogProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  return (
    <div
      className="board-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <div className="promotion-card">
        <p className="promotion-title">Promote pawn to</p>
        <div className="promotion-grid">
          {OPTIONS.map((opt) => (
            <button
              key={opt.piece}
              type="button"
              className="promotion-choice"
              onClick={() => onSelect(opt.piece)}
              aria-label={`Promote to ${opt.label}`}
            >
              <span className="promotion-glyph" aria-hidden="true">
                {color === 'white' ? opt.white : opt.black}
              </span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          style={{ width: '100%' }}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
