import { useSearchParams } from 'react-router-dom'
import type { CloneVersionInfo } from '../../types'

export function VersionsCompare({ versions }: { versions: CloneVersionInfo[] }) {
  const [search, setSearch] = useSearchParams()
  if (versions.length < 2) return <div className="empty-state"><h2>One version is a beginning.</h2><p>Save a second clone to see what has changed. Updates become available after 100 new games.</p></div>
  const left = versions.find(v => v.version === search.get('left')) ?? versions[0]
  const right = versions.find(v => v.version === search.get('right') && v.version !== left.version) ?? [...versions].reverse().find(v => v.version !== left.version)!
  const select = (side: 'left' | 'right', version: string) => {
    const next = new URLSearchParams(search); next.set(side, version); setSearch(next, { replace: true })
  }
  const rows = [
    { label: 'Games used', value: (v: CloneVersionInfo) => v.gamesUsed.toLocaleString() },
    { label: 'Match to your held-out moves', value: (v: CloneVersionInfo) => `${v.fineTunedAccuracy.toFixed(1)}%` },
    { label: 'Base model match', value: (v: CloneVersionInfo) => `${v.baselineAccuracy.toFixed(1)}%` },
    { label: 'Opening shift', value: (v: CloneVersionInfo) => v.topOpeningShift ?? 'Not available yet' },
    { label: 'Blunders per game', value: (v: CloneVersionInfo) => v.blunderRatePerGame?.toFixed(2) ?? 'Not available yet' },
    { label: 'Sample confidence', value: (v: CloneVersionInfo) => v.earlySignal ? 'Early signal · small sample' : 'Established sample' },
  ]
  return <div className="version-comparison">
    <p>Compare how two saved clones match your play. Small differences are early signals, not proof of improvement.</p>
    <div className="compare-pickers">{(['left', 'right'] as const).map(side => <label key={side} className="form-label">{side === 'left' ? 'Earlier self' : 'Other self'}<select className="select" aria-label={side === 'left' ? 'Earlier self' : 'Other self'} value={side === 'left' ? left.version : right.version} onChange={e => select(side, e.target.value)}>{versions.map(v => <option key={v.version} disabled={side === 'right' && v.version === left.version} value={v.version}>{v.version}</option>)}</select></label>)}</div>
    <div className="table-scroll"><table className="data-table"><caption>Clone versions · each column is a saved clone</caption><thead><tr><th scope="col">Measure</th><th scope="col" className="clone-label">Clone {left.version}</th><th scope="col" className="clone-label">Clone {right.version}</th></tr></thead><tbody>{rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.value(left)}</td><td>{row.value(right)}</td></tr>)}</tbody></table></div>
  </div>
}
