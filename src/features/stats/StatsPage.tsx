import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPlayerStats } from '../../api/client'
import { MiniBoard } from '../../components/MiniBoard'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { BlunderExample, PlayerStatsResponse } from '../../types'
import { LossesChart } from './LossesChart'
import { OpeningsTable } from './OpeningsTable'
import './stats.css'

export function StatsPage() {
  const { username } = useActiveUser()
  const [result, setResult] = useState<{
    username: string
    reloadKey: number
    data: PlayerStatsResponse | null
    error: string | null
  } | null>(null)
  const [activeExample, setActiveExample] = useState<BlunderExample | null>(null)

  const [reloadKey, setReloadKey] = useState(0)
  const loading = result?.username !== username || result?.reloadKey !== reloadKey
  const stats = result?.data
  const error = result?.error

  useEffect(() => {
    if (!username) return
    let cancelled = false

    void (async () => {
      try {
        const data = await getPlayerStats(username)
        if (cancelled) return
        setResult({ username, reloadKey, data, error: null })
      } catch (err) {
        if (cancelled) return
        setResult({
          username,
          reloadKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to load stats.',
        })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [username, reloadKey])

  if (!username) {
    return (
      <section className="card" style={{ maxWidth: '540px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ marginTop: 0 }}>No player selected</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Import your Lichess games first to see opening loss rates, time-loss breakdowns, and
          repeated blunders.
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
        <p style={{ margin: 0 }}>Loading stats for {username}…</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="card" role="alert">
        <h1 style={{ marginTop: 0 }}>Could not load stats</h1>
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

  if (!stats || stats.totalGames === 0) {
    return (
      <section className="card">
        <h1 style={{ marginTop: 0 }}>No games analysed yet</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Fetch games for {username} to populate opening and blunder statistics.
        </p>
        <Link to="/" className="btn btn-primary">
          Import games
        </Link>
      </section>
    )
  }

  return (
    <section className="stats-page" aria-label="Player statistics">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <h1 style={{ margin: 0 }}>Stats for {stats.username}</h1>
        <span className="tag tabular-nums">{stats.totalGames} rated games</span>
      </div>

      <div className="stats-facts">
        {stats.facts.map((fact) => (
          <div key={fact.id} className="fact-tile">
            <div className="control-label">{fact.label}</div>
            <div className="tabular-nums" style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>
              {fact.value}
            </div>
            {fact.detail && (
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {fact.detail}
              </div>
            )}
          </div>
        ))}
      </div>

      <OpeningsTable openings={stats.openings} overallLossRate={stats.overallLossRate} />

      <LossesChart losses={stats.losses} />

      <div className="card">
        <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>
          Repeated blunder patterns
        </h2>
        {stats.blunders.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>No blunder patterns detected yet.</p>
        ) : (
          <div className="blunders-grid">
            {stats.blunders.map((pattern) => (
              <div key={pattern.id} className="card blunder-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 'var(--space-2)',
                  }}
                >
                  <strong>{pattern.label}</strong>
                  <span className="tag tabular-nums">{pattern.gameCount} games</span>
                </div>
                {pattern.earlySignal && (
                  <span className="tag tag-warning" style={{ alignSelf: 'flex-start' }}>
                    Early signal · small sample
                  </span>
                )}
                <p
                  style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}
                >
                  {pattern.description}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {pattern.examples.map((ex) => (
                    <button
                      key={`${ex.gameId}-${ex.moveNumber}`}
                      type="button"
                      className="btn btn-secondary example-btn tabular-nums"
                      onClick={() => setActiveExample(ex)}
                    >
                      <span>
                        Move {ex.moveNumber}: {ex.playedMove} (best {ex.bestMove})
                      </span>
                      <span>-{ex.winDropPct.toFixed(1)}%</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {activeExample && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Blunder example position"
        >
          <div className="modal-card">
            <h2 className="modal-title">
              Move {activeExample.moveNumber} ({activeExample.phase})
            </h2>
            <p
              style={{
                margin: '0 0 var(--space-3)',
                color: 'var(--text-secondary)',
                fontSize: 'var(--text-sm)',
              }}
            >
              Played <strong className="mono">{activeExample.playedMove}</strong> instead of{' '}
              <strong className="mono">{activeExample.bestMove}</strong> (-
              {activeExample.winDropPct.toFixed(1)}% win probability).
            </p>
            <MiniBoard
              fen={activeExample.fen}
              label={`Position at move ${activeExample.moveNumber}`}
            />
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveExample(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
