import { copy } from '../../content/copy'
import { useMemo, useState } from 'react'
import type { OpeningStat } from '../../types'

type SortKey = 'games' | 'lossRate' | 'lossDelta'

interface OpeningsTableProps {
  openings: OpeningStat[]
  overallLossRate: number
}

export function OpeningsTable({ openings, overallLossRate }: OpeningsTableProps) {
  const [colorFilter, setColorFilter] = useState<'all' | 'white' | 'black'>('all')
  const [minGames, setMinGames] = useState<number>(10)
  const [sortBy, setSortBy] = useState<SortKey>('lossDelta')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const filtered = useMemo(() => {
    return openings
      .filter((row) => (colorFilter === 'all' ? true : row.color === colorFilter))
      .filter((row) => row.games >= minGames)
      .sort((a, b) => {
        const diff = a[sortBy] - b[sortBy]
        return sortDir === 'asc' ? diff : -diff
      })
  }, [openings, colorFilter, minGames, sortBy, sortDir])

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortBy(key)
      setSortDir('desc')
    }
  }

  return (
    <div className="tool-section">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--space-2)',
        }}
      >
        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
          {copy.OpeningsTable.losingOpenings}
        </h2>
        <span className="tag tabular-nums">
          {copy.OpeningsTable.overallLossRate}
          {(overallLossRate * 100).toFixed(1)}
          {copy.OpeningsTable.text}
        </span>
      </div>

      <div className="table-controls" style={{ marginTop: 'var(--space-4)' }}>
        <div>
          <label htmlFor="opening-color" className="control-label">
            {copy.OpeningsTable.colour}
          </label>
          <select
            id="opening-color"
            className="select"
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value as 'all' | 'white' | 'black')}
          >
            <option value="all">{copy.OpeningsTable.allColours}</option>
            <option value="white">{copy.OpeningsTable.white}</option>
            <option value="black">{copy.OpeningsTable.black}</option>
          </select>
        </div>
        <div>
          <label htmlFor="opening-min-games" className="control-label">
            {copy.OpeningsTable.minimumGames}
          </label>
          <select
            id="opening-min-games"
            className="select tabular-nums"
            value={minGames}
            onChange={(e) => setMinGames(Number(e.target.value))}
          >
            <option value={10}>{copy.OpeningsTable.step10Games}</option>
            <option value={20}>{copy.OpeningsTable.step20Games}</option>
            <option value={30}>{copy.OpeningsTable.step30Games}</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          {copy.OpeningsTable.noOpeningsMatchTheCurrentFilter}
          {minGames}
          {copy.OpeningsTable.games}
        </p>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{copy.OpeningsTable.opening}</th>
                <th>{copy.OpeningsTable.colour2}</th>
                <th
                  aria-sort={
                    sortBy === 'games' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button type="button" className="sort-btn" onClick={() => toggleSort('games')}>
                    {copy.OpeningsTable.games2}
                    {sortBy === 'games' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th>{copy.OpeningsTable.wDL}</th>
                <th
                  aria-sort={
                    sortBy === 'lossRate'
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button type="button" className="sort-btn" onClick={() => toggleSort('lossRate')}>
                    {copy.OpeningsTable.loss}
                    {sortBy === 'lossRate' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortBy === 'lossDelta'
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => toggleSort('lossDelta')}
                  >
                    {copy.OpeningsTable.vsAvg}
                    {sortBy === 'lossDelta' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const deltaPct = (row.lossDelta * 100).toFixed(1)
                const sign = row.lossDelta > 0 ? '+' : ''
                return (
                  <tr key={`${row.eco}-${row.color}-${row.name}`}>
                    <td>
                      <span
                        className="mono"
                        style={{ color: 'var(--text-muted)', marginRight: 'var(--space-2)' }}
                      >
                        {row.eco}
                      </span>
                      {row.name}
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{row.color}</td>
                    <td className="tabular-nums">{row.games}</td>
                    <td className="tabular-nums">
                      {row.wins} {copy.OpeningsTable.text2}
                      {row.draws} {copy.OpeningsTable.text2}
                      {row.losses}
                    </td>
                    <td className="tabular-nums">
                      {(row.lossRate * 100).toFixed(1)}
                      {copy.OpeningsTable.text3}
                    </td>
                    <td className="tabular-nums">
                      <span className={row.lossDelta > 0 ? 'tag tag-warning' : 'tag'}>
                        {sign}
                        {deltaPct}
                        {copy.OpeningsTable.text}
                        {row.lossDelta > 0 ? copy.worse : copy.better}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
