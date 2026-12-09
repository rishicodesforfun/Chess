import type { MoveRecord } from '../types'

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
  const canStepBack = activePly > 0
  const canStepForward = activePly < totalPlies

  return (
    <div className="move-history">
      <div className="move-nav" role="toolbar" aria-label="Move navigation">
        <button
          type="button"
          className="nav-step-button"
          onClick={() => onSelectPly(0)}
          disabled={!canStepBack}
          aria-label="Go to start position"
          title="Start position (Home)"
        >
          |&lt;
        </button>
        <button
          type="button"
          className="nav-step-button"
          onClick={() => onSelectPly(activePly - 1)}
          disabled={!canStepBack}
          aria-label="Previous move"
          title="Previous move (Left arrow)"
        >
          &lt;
        </button>
        <button
          type="button"
          className="nav-step-button"
          onClick={() => onSelectPly(activePly + 1)}
          disabled={!canStepForward}
          aria-label="Next move"
          title="Next move (Right arrow)"
        >
          &gt;
        </button>
        <button
          type="button"
          className="nav-step-button"
          onClick={() => onSelectPly(totalPlies)}
          disabled={!canStepForward}
          aria-label="Go to live position"
          title="Live position (End)"
        >
          &gt;|
        </button>
      </div>

      <ol className="move-list" aria-label="Move history">
        {rows.length === 0 ? (
          <li className="empty-moves">Make the first move.</li>
        ) : (
          rows.map((row) => {
            const blackMove = row.black
            return (
              <li className="move-row" key={row.moveNumber}>
                <span className="move-number">{row.moveNumber}.</span>
                <button
                  type="button"
                  className={`move-button${activePly === row.white.ply ? ' is-active' : ''}`}
                  onClick={() => onSelectPly(row.white.ply)}
                  aria-label={`Move ${row.moveNumber} White: ${row.white.san}`}
                  aria-current={activePly === row.white.ply ? 'step' : undefined}
                >
                  {row.white.san}
                </button>
                {blackMove ? (
                  <button
                    type="button"
                    className={`move-button${activePly === blackMove.ply ? ' is-active' : ''}`}
                    onClick={() => onSelectPly(blackMove.ply)}
                    aria-label={`Move ${row.moveNumber} Black: ${blackMove.san}`}
                    aria-current={activePly === blackMove.ply ? 'step' : undefined}
                  >
                    {blackMove.san}
                  </button>
                ) : (
                  <span className="move-placeholder" aria-hidden="true" />
                )}
              </li>
            )
          })
        )}
      </ol>
    </div>
  )
}
