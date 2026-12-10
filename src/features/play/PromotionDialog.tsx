import { LazyMotion, domAnimation, m } from 'motion/react'
import { useReducedMotion } from '../../components/useReducedMotion'
import { copy } from '../../content/copy'
import type { Color, PromotionPiece } from '../../types'

interface PromotionDialogProps {
  color: Color
  onSelect: (piece: PromotionPiece) => void
  onCancel: () => void
}

const OPTIONS: Array<{ piece: PromotionPiece; label: string; white: string; black: string }> = [
  { piece: 'q', label: copy.PromotionDialog.queen, white: '♕', black: '♛' },
  { piece: 'r', label: copy.PromotionDialog.rook, white: '♖', black: '♜' },
  { piece: 'b', label: copy.PromotionDialog.bishop, white: '♗', black: '♝' },
  { piece: 'n', label: copy.PromotionDialog.knight, white: '♘', black: '♞' },
]

export function PromotionDialog({ color, onSelect, onCancel }: PromotionDialogProps) {
  const reduced = useReducedMotion()
  return (
    <LazyMotion features={domAnimation}>
      <div
        className="board-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={copy.PromotionDialog.choosePromotionPiece}
      >
        <m.div
          className="promotion-card"
          initial={{ opacity: reduced ? 1 : 0, scale: reduced ? 1 : 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={
            reduced
              ? { duration: 0.08 }
              : { type: 'spring', stiffness: 320, damping: 30, mass: 0.8 }
          }
        >
          <p className="promotion-title">{copy.PromotionDialog.promotePawnTo}</p>
          <div className="promotion-grid">
            {OPTIONS.map((opt) => (
              <button
                key={opt.piece}
                type="button"
                className="promotion-choice"
                onClick={() => onSelect(opt.piece)}
                aria-label={copy.PromotionDialog.promoteTo(opt.label)}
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
            {copy.PromotionDialog.cancel}
          </button>
        </m.div>
      </div>
    </LazyMotion>
  )
}
