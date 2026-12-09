import type { TerminationBreakdown } from '../../types'

interface LossesChartProps {
  losses: TerminationBreakdown
}

export function LossesChart({ losses }: LossesChartProps) {
  const rows = [
    { id: 'resignation', label: 'Resignation', count: losses.resignation, color: 'var(--accent)' },
    { id: 'checkmate', label: 'Checkmate', count: losses.checkmate, color: 'var(--status-danger)' },
    {
      id: 'time',
      label: 'Time forfeit',
      count: losses.timeForfeit,
      color: 'var(--status-warning)',
      note: `${losses.timeForfeitFinePosition} fine pos / ${losses.timeForfeitBadPosition} bad pos`,
    },
    { id: 'other', label: 'Other', count: losses.other, color: 'var(--text-muted)' },
  ]

  const total = rows.reduce((sum, item) => sum + item.count, 0)

  return (
    <div className="card">
      <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>How you lose</h2>
      {total === 0 ? (
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>No loss records available yet.</p>
      ) : (
        <>
          <svg
            width="100%"
            height="32"
            viewBox="0 0 400 32"
            role="img"
            aria-label={`Loss breakdown: Resignation ${losses.resignation}, Checkmate ${losses.checkmate}, Time forfeit ${losses.timeForfeit}, Other ${losses.other}`}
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
                <th>Termination</th>
                <th>Losses</th>
                <th>Share</th>
                <th>Details</th>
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
                  <td className="tabular-nums">{((row.count / total) * 100).toFixed(1)}%</td>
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
