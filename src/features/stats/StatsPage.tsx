import { errorMessage } from '../../content/errors'
import { DialogNavigation } from '../../components/ConfirmDialog'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { getPlayerStats } from '../../api/client'
import { MiniBoard } from '../../components/MiniBoard'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { BlunderExample, PlayerStatsResponse } from '../../types'
import { LossesChart } from './LossesChart'
import { OpeningsTable } from './OpeningsTable'
import './stats.css'
const InsightsStory = lazy(() =>
  import('./InsightsStory').then((m) => ({ default: m.InsightsStory })),
)

export function StatsPage() {
  const { username } = useActiveUser()
  const location = useLocation()
  const [search, setSearch] = useSearchParams()
  const story =
    search.get('view') === 'story' ||
    (search.get('view') !== 'table' && location.pathname === routes.stats.path)
  useEffect(() => {
    if (!story && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView?.()
  }, [story, location.hash])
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
          error: errorMessage(err, copy.StatsPage.unableToLoadStats),
        })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [username, reloadKey])

  if (!username) {
    return (
      <section className="empty-state" style={{ maxWidth: '540px', margin: 'var(--space-8) auto' }}>
        <h1 style={{ marginTop: 0 }}>{copy.StatsPage.noPlayerSelected}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.StatsPage.importYourLichessGamesFirstToSee}
        </p>
        <Link to={routes.home.path} className="btn btn-primary">
          {copy.StatsPage.goToOnboarding}
        </Link>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="empty-state" aria-busy="true">
        <h1>Insights</h1>
        <p style={{ margin: 0 }}>
          {copy.StatsPage.loadingStatsFor}
          {username}
          {copy.StatsPage.text}
        </p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="card" role="alert">
        <h1 style={{ marginTop: 0 }}>{copy.StatsPage.couldNotLoadStats}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setReloadKey((k) => k + 1)
          }}
        >
          {copy.StatsPage.retry}
        </button>
      </section>
    )
  }

  if (!stats || stats.totalGames === 0) {
    return (
      <section className="card">
        <h1 style={{ marginTop: 0 }}>{copy.StatsPage.noGamesAnalysedYet}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {copy.StatsPage.fetchGamesFor}
          {username} {copy.StatsPage.toPopulateOpeningAndBlunderStatistics}
        </p>
        <Link to={routes.home.path} className="btn btn-primary">
          {copy.StatsPage.importGames}
        </Link>
      </section>
    )
  }

  return (
    <section className="stats-page" aria-label={copy.StatsPage.playerStatistics}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
        }}
      >
        <h1 style={{ margin: 0 }}>
          {copy.StatsPage.statsFor}
          {stats.username}
        </h1>
        <span className="tag tabular-nums">
          {stats.totalGames} {copy.StatsPage.ratedGames}
        </span>
      </div>

      <div className="view-toggle" role="group" aria-label={copy.mirror.view}>
        <button type="button" aria-pressed={story} onClick={() => setSearch({ view: 'story' })}>
          {copy.mirror.story}
        </button>
        <button type="button" aria-pressed={!story} onClick={() => setSearch({ view: 'table' })}>
          {copy.mirror.table}
        </button>
      </div>
      {story ? (
        <Suspense fallback={<p aria-busy="true">Loading your story?</p>}>
          <InsightsStory stats={stats} onExample={setActiveExample} />
        </Suspense>
      ) : (
        <>
          <div className="stats-facts">
            {stats.facts.map((fact) => (
              <div key={fact.id} className="fact-tile">
                <div className="control-label">{fact.label}</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)' }}
                >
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

          <div id="openings">
            <OpeningsTable openings={stats.openings} overallLossRate={stats.overallLossRate} />
          </div>

          <div id="losses">
            <LossesChart losses={stats.losses} />
          </div>

          <div className="tool-section" id="patterns">
            <h2 style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--text-lg)' }}>
              {copy.StatsPage.repeatedBlunderPatterns}
            </h2>
            {stats.blunders.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {copy.StatsPage.noBlunderPatternsDetectedYet}
              </p>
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
                      <span className="tag tabular-nums">
                        {pattern.gameCount} {copy.StatsPage.games}
                      </span>
                    </div>
                    {pattern.earlySignal && (
                      <span className="tag tag-warning" style={{ alignSelf: 'flex-start' }}>
                        {copy.StatsPage.earlySignalSmallSample}
                      </span>
                    )}
                    <p
                      style={{
                        margin: 0,
                        fontSize: 'var(--text-sm)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {pattern.description}
                    </p>
                    <div
                      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}
                    >
                      {pattern.examples.map((ex) => (
                        <button
                          key={`${ex.gameId}-${ex.moveNumber}`}
                          type="button"
                          className="btn btn-secondary example-btn tabular-nums"
                          onClick={() => setActiveExample(ex)}
                        >
                          <span>
                            {copy.StatsPage.move}
                            {ex.moveNumber}
                            {copy.StatsPage.text2}
                            {ex.playedMove} {copy.StatsPage.best}
                            {ex.bestMove}
                            {copy.StatsPage.text3}
                          </span>
                          <span>
                            {copy.StatsPage.text4}
                            {ex.winDropPct.toFixed(1)}
                            {copy.StatsPage.text5}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      <DialogNavigation open={activeExample !== null} onClose={() => setActiveExample(null)} />
      {activeExample && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={copy.StatsPage.blunderExamplePosition}
        >
          <div className="modal-card">
            <h2 className="modal-title">
              {copy.StatsPage.move}
              {activeExample.moveNumber} {copy.StatsPage.text6}
              {activeExample.phase}
              {copy.StatsPage.text3}
            </h2>
            <p
              style={{
                margin: '0 0 var(--space-3)',
                color: 'var(--text-secondary)',
                fontSize: 'var(--text-sm)',
              }}
            >
              {copy.StatsPage.played}
              <strong className="mono">{activeExample.playedMove}</strong>{' '}
              {copy.StatsPage.insteadOf} <strong className="mono">{activeExample.bestMove}</strong>{' '}
              {copy.StatsPage.text7}
              {activeExample.winDropPct.toFixed(1)}
              {copy.StatsPage.winProbability}
            </p>
            <MiniBoard
              fen={activeExample.fen}
              label={copy.StatsPage.positionAtMove(activeExample.moveNumber)}
            />
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveExample(null)}
              >
                {copy.StatsPage.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
