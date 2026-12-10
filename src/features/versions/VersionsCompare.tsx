import { copy } from '../../content/copy'
import { useSearchParams } from 'react-router-dom'
import type { CloneVersionInfo } from '../../types'

export function VersionsCompare({ versions }: { versions: CloneVersionInfo[] }) {
  const [search, setSearch] = useSearchParams()
  if (versions.length < 2)
    return (
      <div className="empty-state">
        <h2>{copy.presentation.oneVersionIsABeginning}</h2>
        <p>{copy.presentation.saveASecondCloneToSeeWhatHas}</p>
      </div>
    )
  const left = versions.find((v) => v.version === search.get('left')) ?? versions[0]
  const right =
    versions.find((v) => v.version === search.get('right') && v.version !== left.version) ??
    [...versions].reverse().find((v) => v.version !== left.version)!
  const select = (side: 'left' | 'right', version: string) => {
    const next = new URLSearchParams(search)
    next.set(side, version)
    setSearch(next, { replace: true })
  }
  const rows = [
    { label: 'Games used', value: (v: CloneVersionInfo) => v.gamesUsed.toLocaleString() },
    {
      label: 'Match to your held-out moves',
      value: (v: CloneVersionInfo) => `${v.fineTunedAccuracy.toFixed(1)}%`,
    },
    {
      label: 'Base model match',
      value: (v: CloneVersionInfo) => `${v.baselineAccuracy.toFixed(1)}%`,
    },
    {
      label: 'Opening shift',
      value: (v: CloneVersionInfo) => v.topOpeningShift ?? 'Not available yet',
    },
    {
      label: 'Blunders per game',
      value: (v: CloneVersionInfo) => v.blunderRatePerGame?.toFixed(2) ?? 'Not available yet',
    },
    {
      label: 'Sample confidence',
      value: (v: CloneVersionInfo) =>
        v.earlySignal ? 'Early signal · small sample' : 'Established sample',
    },
  ]
  return (
    <div className="version-comparison">
      <p>{copy.presentation.compareHowTwoSavedClonesMatchYourPlay}</p>
      <div className="compare-pickers">
        {(['left', 'right'] as const).map((side) => (
          <label key={side} className="form-label">
            {side === 'left' ? 'Earlier self' : 'Other self'}
            <select
              className="select"
              aria-label={side === 'left' ? 'Earlier self' : 'Other self'}
              value={side === 'left' ? left.version : right.version}
              onChange={(e) => select(side, e.target.value)}
            >
              {versions.map((v) => (
                <option
                  key={v.version}
                  disabled={side === 'right' && v.version === left.version}
                  value={v.version}
                >
                  {v.version}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label={copy.presentation.versionComparisonTable}
      >
        <table className="data-table">
          <caption>{copy.presentation.cloneVersionsEachColumnIsASavedClone}</caption>
          <thead>
            <tr>
              <th scope="col">{copy.presentation.measure}</th>
              <th scope="col" className="clone-label">
                {copy.presentation.clone}
                {left.version}
              </th>
              <th scope="col" className="clone-label">
                {copy.presentation.clone}
                {right.version}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.value(left)}</td>
                <td>{row.value(right)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
