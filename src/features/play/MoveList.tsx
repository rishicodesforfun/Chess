import { Icon } from '../../components/Icon'
import type { MoveRecord } from '../../types'

interface MoveListProps {
  moves: readonly MoveRecord[]
  activePly: number
  onSelectPly: (ply: number) => void
}

interface MoveRow {
  moveNumber: number
  white: MoveRecord
  black?: MoveRecord
}

function groupMoves(moves: readonly MoveRecord[]): MoveRow[] {
  const rows: MoveRow[] = []
  for (let i = 0; i < moves.length; i += 2) {
    rows.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1],
    })
  }
  return rows
}

export function MoveList({ moves, activePly, onSelectPly }: MoveListProps) {
  const rows = groupMoves(moves)
  const totalPlies = moves.length
  const canBack = activePly > 0
  const canForward = activePly < totalPlies

  return (
    <div className="move-list-wrap">
      <div className="move-nav" role="toolbar" aria-label="Move history navigation">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(0)}
          disabled={!canBack}
          aria-label="First position"
          title="First position (Home)"
        >
          <Icon name="chevrons-left" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(activePly - 1)}
          disabled={!canBack}
          aria-label="Previous move"
          title="Previous move (Left arrow)"
        >
          <Icon name="chevron-left" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(activePly + 1)}
          disabled={!canForward}
          aria-label="Next move"
          title="Next move (Right arrow)"
        >
          <Icon name="chevron-right" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(totalPlies)}
          disabled={!canForward}
          aria-label="Live position"
          title="Live position (End)"
        >
          <Icon name="chevrons-right" size={16} />
        </button>
      </div>

      <ol className="move-list" aria-label="Move list">
        {rows.length === 0 ? (
          <li className="empty-moves">No moves yet. Play a move on the board.</li>
        ) : (
          rows.map((row) => {
            const blackMove = row.black
            return (
              <li key={row.moveNumber} className="move-row">
                <span className="move-num tabular-nums">{row.moveNumber}.</span>
                <button
                  type="button"
                  className={`move-btn mono${activePly === row.white.ply ? ' is-active' : ''}`}
                  onClick={() => onSelectPly(row.white.ply)}
                  aria-label={`Move ${row.moveNumber} White ${row.white.san}`}
                  aria-current={activePly === row.white.ply ? 'step' : undefined}
                >
                  {row.white.san}
                </button>
                {blackMove ? (
                  <button
                    type="button"
                    className={`move-btn mono${activePly === blackMove.ply ? ' is-active' : ''}`}
                    onClick={() => onSelectPly(blackMove.ply)}
                    aria-label={`Move ${row.moveNumber} Black ${blackMove.san}`}
                    aria-current={activePly === blackMove.ply ? 'step' : undefined}
                  >
                    {blackMove.san}
                  </button>
                ) : (
                  <span aria-hidden="true" />
                )}
              </li>
            )
          })
        )}
      </ol>
    </div>
  )
}
