import './moveList.css'
import { copy } from '../../content/copy'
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
      <div className="move-nav" role="toolbar" aria-label={copy.MoveList.moveHistoryNavigation}>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(0)}
          disabled={!canBack}
          aria-label={copy.MoveList.firstPosition}
          title={copy.MoveList.firstPositionHome}
        >
          <Icon name="chevrons-left" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(activePly - 1)}
          disabled={!canBack}
          aria-label={copy.MoveList.previousMove}
          title={copy.MoveList.previousMoveLeftArrow}
        >
          <Icon name="chevron-left" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(activePly + 1)}
          disabled={!canForward}
          aria-label={copy.MoveList.nextMove}
          title={copy.MoveList.nextMoveRightArrow}
        >
          <Icon name="chevron-right" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onSelectPly(totalPlies)}
          disabled={!canForward}
          aria-label={copy.MoveList.livePosition}
          title={copy.MoveList.livePositionEnd}
        >
          <Icon name="chevrons-right" size={16} />
        </button>
      </div>

      <ol className="move-list" aria-label={copy.MoveList.moveList}>
        {rows.length === 0 ? (
          <li className="empty-moves">{copy.MoveList.noMovesYetPlayAMoveOn}</li>
        ) : (
          rows.map((row) => {
            const blackMove = row.black
            return (
              <li key={row.moveNumber} className="move-row">
                <span className="move-num tabular-nums">
                  {row.moveNumber}
                  {copy.MoveList.text}
                </span>
                <button
                  type="button"
                  className={`move-btn mono${activePly === row.white.ply ? ' is-active' : ''}`}
                  onClick={() => onSelectPly(row.white.ply)}
                  aria-label={copy.MoveList.moveWhite(row.moveNumber, row.white.san)}
                  aria-current={activePly === row.white.ply ? 'step' : undefined}
                >
                  {row.white.san}
                </button>
                {blackMove ? (
                  <button
                    type="button"
                    className={`move-btn mono${activePly === blackMove.ply ? ' is-active' : ''}`}
                    onClick={() => onSelectPly(blackMove.ply)}
                    aria-label={copy.MoveList.moveBlack(row.moveNumber, blackMove.san)}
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
