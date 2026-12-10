import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCloneVersions, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useToast } from '../../state/ToastContext'
import type { VersionsResponse } from '../../types'

export function VersionsPage() {
  const navigate = useNavigate()
  const { username, selectedVersion, setSelectedVersion } = useActiveUser()
  const { pushToast } = useToast()

  const [result, setResult] = useState<{
    username: string
    reloadKey: number
    data: VersionsResponse | null
    error: string | null
  } | null>(null)
  const [updating, setUpdating] = useState(false)

  const [reloadKey, setReloadKey] = useState(0)
  const loading = result?.username !== username || result?.reloadKey !== reloadKey
  const data = result?.data
  const error = result?.error

  useEffect(() => {
    if (!username) return
    let cancelled = false

    void (async () => {
      try {
        const res = await getCloneVersions(username)
        if (cancelled) return
        setResult({ username, reloadKey, data: res, error: null })
      } catch (err) {
        if (cancelled) return
        setResult({
          username,
          reloadKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to load clone versions.',
        })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [username, reloadKey])

  const handlePlayVersion = (version: string) => {
    setSelectedVersion(version)
    pushToast(`Selected clone ${version}.`, 'success')
    navigate('/play?mode=clone')
  }

  const handleUpdateClone = async () => {
    if (!username) return
    setUpdating(true)
    try {
      await startCloneJob(username, 'lichess')
      navigate('/progress', { state: { username } })
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not start clone update.', 'error')
    } finally {
      setUpdating(false)
    }
  }

  if (!username) {
    return (
      <section className="card" style={{ maxWidth: '540px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ marginTop: 0 }}>No clone versions yet</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Import your games and train your first clone to compare versions over time.
        </p>
        <Link to="/" className="btn btn-primary">
          Go to onboarding
        </Link>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="card" aria-busy="true">
        <p style={{ margin: 0 }}>Loading clone versions for {username}…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="card" role="alert">
        <h1 style={{ marginTop: 0 }}>Could not load versions</h1>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setReloadKey((k) => k + 1)
          }}
        >
          Retry
        </button>
      </section>
    )
  }

  const versions = data?.versions ?? []
  const newGames = data?.newGamesSinceLastTrain ?? 0

  return (
    <section
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}
      aria-label="Clone versions"
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Clone versions for {username}</h1>
          <p
            style={{
              margin: 'var(--space-1) 0 0',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            Active on board: <strong>{selectedVersion}</strong> ·{' '}
            <span className="tabular-nums">{newGames}</span> new games since last training
          </p>
        </div>

        {newGames >= 100 && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={updating}
            onClick={() => void handleUpdateClone()}
          >
            {updating ? 'Starting update…' : `Update your clone (${newGames} new games)`}
          </button>
        )}
      </div>

      {versions.length === 0 ? (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>No saved clone weights</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Train your first clone (v1) to unlock version comparison and “play your past self”.
          </p>
          <Link to="/" className="btn btn-primary">
            Build v1
          </Link>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 'var(--space-4)',
            }}
          >
            {versions.map((ver, idx) => {
              const isPastSelf = idx < versions.length - 1
              const isSelected = ver.version === selectedVersion
              return (
                <div
                  key={ver.version}
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <strong style={{ fontSize: 'var(--text-lg)' }}>{ver.version}</strong>
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      {ver.earlySignal && <span className="tag tag-warning">Early signal</span>}
                      {isSelected && <span className="tag">Selected</span>}
                    </div>
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                  >
                    Games used: {ver.gamesUsed} · Match: {ver.fineTunedAccuracy.toFixed(1)}% (base{' '}
                    {ver.baselineAccuracy.toFixed(1)}%)
                  </div>
                  <button
                    type="button"
                    className={isSelected ? 'btn btn-secondary' : 'btn btn-primary'}
                    onClick={() => handlePlayVersion(ver.version)}
                  >
                    {isPastSelf ? `Play your past self (${ver.version})` : `Play ${ver.version}`}
                  </button>
                </div>
              )
            })}
          </div>

          <div className="card">
            <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>
              Version comparison
            </h2>
            {versions.length < 2 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                Not enough data yet — train v2 once you have 100+ new games to compare accuracy,
                opening shifts, and blunder rate across versions.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Held-out accuracy</th>
                      <th>Opening shift</th>
                      <th>Blunder rate / game</th>
                      <th>Signal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {versions.map((ver) => (
                      <tr key={ver.version}>
                        <td>
                          <strong>{ver.version}</strong>
                        </td>
                        <td className="tabular-nums">{ver.fineTunedAccuracy.toFixed(1)}%</td>
                        <td>{ver.topOpeningShift ?? '—'}</td>
                        <td className="tabular-nums">
                          {ver.blunderRatePerGame !== undefined
                            ? ver.blunderRatePerGame.toFixed(2)
                            : '—'}
                        </td>
                        <td>
                          {ver.earlySignal ? (
                            <span className="tag tag-warning">Early signal</span>
                          ) : (
                            <span className="tag">Established</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
