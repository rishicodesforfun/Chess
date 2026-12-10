import { copy } from '../../content/copy'
import type { Color, PieceType } from '../../types'

const GLYPHS: Record<PieceType, { white: string; black: string }> = {
  p: { white: '♙', black: '♟' },
  n: { white: '♘', black: '♞' },
  b: { white: '♗', black: '♝' },
  r: { white: '♖', black: '♜' },
  q: { white: '♕', black: '♛' },
}

interface PlayerCardProps {
  identity?: 'you' | 'clone'
  color: Color
  name: string
  subtitle: string
  captured: PieceType[]
  advantage: number
  isTurn: boolean
  isThinking: boolean
}

export function PlayerCard({
  identity,
  color,
  name,
  subtitle,
  captured,
  advantage,
  isTurn,
  isThinking,
}: PlayerCardProps) {
  const capturedColor: Color = color === 'white' ? 'black' : 'white'

  return (
    <div
      className={`player-card${identity ? ' identity-' + identity : ''}${isTurn ? ' is-turn' : ''}`}
    >
      <div className="player-identity">
        <span className={`player-dot ${color}`} aria-hidden="true" />
        <div>
          <div className="player-name">
            {identity && (
              <span className="identity-label">{identity === 'you' ? 'YOU' : 'CLONE'}</span>
            )}
            {name}
          </div>
          <div className="player-subtitle">{subtitle}</div>
        </div>
      </div>

      <div className="player-meta">
        {captured.length > 0 && (
          <span
            className="captured-list"
            role="img"
            aria-label={copy.PlayerCard.capturedPieces(captured.length)}
          >
            {captured.map((piece, idx) => (
              <span key={`${piece}-${idx}`} aria-hidden="true">
                {GLYPHS[piece][capturedColor]}
              </span>
            ))}
          </span>
        )}
        {advantage > 0 && (
          <span
            className="material-adv tabular-nums"
            role="img"
            aria-label={copy.PlayerCard.materialAdvantage(advantage)}
          >
            {copy.PlayerCard.text}
            {advantage}
          </span>
        )}
        {isThinking ? (
          <span className="turn-pill is-thinking">{copy.PlayerCard.thinking}</span>
        ) : isTurn ? (
          <span className="turn-pill">{copy.PlayerCard.toMove}</span>
        ) : null}
      </div>
    </div>
  )
}
