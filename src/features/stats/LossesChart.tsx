import { copy } from '../../content/copy'
import type { TerminationBreakdown } from '../../types'

interface LossesChartProps {
  losses: TerminationBreakdown
}

export function LossesChart({ losses }: LossesChartProps) {
  const rows = [
    {
      id: 'resignation',
      label: copy.LossesChart.resignation,
      count: losses.resignation,
      color: 'var(--text-primary)',
    },
    {
      id: 'checkmate',
      label: copy.LossesChart.checkmate,
      count: losses.checkmate,
      color: 'var(--border-strong)',
    },
    {
      id: 'time',
      label: copy.LossesChart.timeForfeit,
      count: losses.timeForfeit,
      color: 'var(--text-secondary)',
      note: copy.LossesChart.finePosBadPos(
        losses.timeForfeitFinePosition,
        losses.timeForfeitBadPosition,
      ),
    },
    { id: 'other', label: copy.LossesChart.other, count: losses.other, color: 'var(--text-muted)' },
  ]

  const total = rows.reduce((sum, item) => sum + item.count, 0)

  return (
    <div className="tool-section">
      <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>
        {copy.LossesChart.howYouLose}
      </h2>
      {total === 0 ? (
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
          {copy.LossesChart.noLossRecordsAvailableYet}
        </p>
      ) : (
        <>
          <svg
            width="100%"
            height="32"
            viewBox="0 0 400 32"
            role="img"
            aria-label={copy.LossesChart.lossBreakdownResignationCheckmateTimeForfeitOther(
              losses.resignation,
              losses.checkmate,
              losses.timeForfeit,
              losses.other,
            )}
            style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', display: 'block' }}
          >
            {(() => {
              let xOffset = 0
              return rows.map((row) => {
                const width = (row.count / total) * 400
                const rect = (
                  <rect key={row.id} x={xOffset} y={0} width={width} height={32} fill={row.color} />
                )
                xOffset += width
                return rect
              })
            })()}
          </svg>

          <table className="data-table" style={{ marginTop: 'var(--space-4)' }}>
            <thead>
              <tr>
                <th>{copy.LossesChart.termination}</th>
                <th>{copy.LossesChart.losses}</th>
                <th>{copy.LossesChart.share}</th>
                <th>{copy.LossesChart.details}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        width: 10,
                        height: 10,
                        borderRadius: 'var(--radius-pill)',
                        background: row.color,
                        marginRight: 'var(--space-2)',
                      }}
                    />
                    {row.label}
                  </td>
                  <td className="tabular-nums">{row.count}</td>
                  <td className="tabular-nums">
                    {((row.count / total) * 100).toFixed(1)}
                    {copy.LossesChart.text}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{row.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
