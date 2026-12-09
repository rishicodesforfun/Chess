import { useEffect } from 'react'
import type { Color, PromotionPiece } from '../types'

interface PromotionPickerProps {
  color: Color
  onSelect: (piece: PromotionPiece) => void
  onCancel: () => void
}

const PROMOTION_OPTIONS: Array<{
  piece: PromotionPiece
  label: string
  white: string
  black: string
}> = [
  { piece: 'q', label: 'Queen', white: '♕', black: '♛' },
  { piece: 'r', label: 'Rook', white: '♖', black: '♜' },
  { piece: 'b', label: 'Bishop', white: '♗', black: '♝' },
  { piece: 'n', label: 'Knight', white: '♘', black: '♞' },
]

export function PromotionPicker({ color, onSelect, onCancel }: PromotionPickerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      className="promotion-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <div className="promotion-dialog">
        <p className="promotion-title">Promote pawn to</p>
        <div className="promotion-options">
          {PROMOTION_OPTIONS.map((option) => (
            <button
              key={option.piece}
              type="button"
              className="promotion-option"
              onClick={() => onSelect(option.piece)}
              aria-label={`Promote to ${option.label}`}
            >
              <span className="promotion-glyph" aria-hidden="true">
                {color === 'white' ? option.white : option.black}
              </span>
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="secondary-button promotion-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}
