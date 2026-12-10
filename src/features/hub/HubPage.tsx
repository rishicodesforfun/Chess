import { errorMessage } from '../../content/errors'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCloneStatus, getCloneVersions, getPlayerStats, startCloneJob } from '../../api/client'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { CloneJobStatus, PlayerStatsResponse, VersionsResponse } from '../../types'
import './hub.css'

export function HubPage() {
  const { username, setSelectedVersion } = useActiveUser()
  const navigate = useNavigate()
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<{
    username: string
    reload: number
    stats?: PlayerStatsResponse
    versions?: VersionsResponse
    job?: CloneJobStatus
    errors: string[]
  }>()
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState('')
  useEffect(() => {
    let active = true
    let pendingJob = false
    try {
      pendingJob = localStorage.getItem('playyourself.job.v1') === username
    } catch {
      /* No persisted job marker. */
    }
    void Promise.allSettled([
      getPlayerStats(username),
      getCloneVersions(username),
      pendingJob ? getCloneStatus(username) : Promise.resolve(undefined),
    ]).then(([stats, versions, job]) => {
      if (!active) return
      setResult({
        username,
        reload,
        stats: stats.status === 'fulfilled' ? stats.value : undefined,
        versions: versions.status === 'fulfilled' ? versions.value : undefined,
        job: job.status === 'fulfilled' ? job.value : undefined,
        errors: [stats, versions, job].flatMap((value) =>
          value.status === 'rejected' ? [errorMessage(value.reason, copy.hub.loadError)] : [],
        ),
      })
    })
    return () => {
      active = false
    }
  }, [username, reload])
  const loading = result?.username !== username || result?.reload !== reload
  const latest = result?.versions?.versions.at(-1)
  const pending =
    result?.job && ['fetching_games', 'analysing', 'training'].includes(result.job.stage)
  const newGames = result?.versions?.newGamesSinceLastTrain
  const opening = result?.stats?.openings
    .filter((row) => row.games >= 10 && row.lossDelta > 0)
    .sort((a, b) => b.lossDelta - a.lossDelta)[0]
  const fact = result?.stats?.facts[0]
  const start = async () => {
    setStarting(true)
    setStartError('')
    try {
      await startCloneJob(username, 'lichess')
      try {
        localStorage.setItem('playyourself.job.v1', username)
      } catch {
        /* Progress remains reachable. */
      }
      navigate(routes.progress.path, { state: { username } })
    } catch (error) {
      setStartError(errorMessage(error, copy.hub.startError))
    } finally {
      setStarting(false)
    }
  }
  return (
    <section className="hub-page">
      <div className="page-heading">
        <p className="section-label">THE MIRROR</p>
        <h1>{copy.hub.welcome(username)}</h1>
        <p>{copy.hub.subtitle}</p>
      </div>
      {loading ? (
        <p aria-busy="true">{copy.hub.loading}</p>
      ) : (
        <>
          {result?.errors.length ? (
            <div className="banner banner-warning" role="alert">
              <span>
                {copy.hub.partialError} {result.errors[0]}
              </span>
              <button className="btn btn-secondary" onClick={() => setReload((value) => value + 1)}>
                {copy.hub.retry}
              </button>
            </div>
          ) : null}
          <div className="hub-next">
            <div>
              <p className="section-label">{copy.hub.nextMove}</p>
              <h2>
                {pending
                  ? copy.hub.finish
                  : latest && newGames !== undefined && newGames >= 100
                    ? copy.hub.catchUp
                    : latest
                      ? copy.hub.meet
                      : copy.hub.build}
              </h2>
              <p>
                {pending
                  ? copy.hub.running
                  : latest
                    ? copy.hub.ready(latest.version, latest.gamesUsed)
                    : copy.hub.noClone}
              </p>
              {pending ? (
                <Link className="btn btn-primary" to={routes.progress.path}>
                  {copy.hub.progress}
                </Link>
              ) : latest && newGames !== undefined && newGames >= 100 ? (
                <Link className="btn btn-primary" to={routes.update.path}>
                  {copy.hub.update}
                </Link>
              ) : latest ? (
                <Link
                  className="btn btn-primary"
                  onClick={() => setSelectedVersion(latest.version)}
                  to={`${routes.play.path}?mode=clone`}
                >
                  {copy.hub.play}
                </Link>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={starting}
                  onClick={() => void start()}
                >
                  {starting ? copy.hub.starting : copy.hub.buildAction}
                </button>
              )}
            </div>
            <div className="hub-duality" aria-hidden="true">
              <span>YOU</span>
              <i />
              <i />
              <span>CLONE</span>
            </div>
          </div>
          {startError && (
            <p className="banner banner-danger" role="alert">
              {startError}
            </p>
          )}
          <div className="hub-details">
            <div className="hub-finding">
              <p className="section-label">{copy.hub.finding}</p>
              {opening ? (
                <>
                  <strong className="hub-number">
                    +{(opening.lossDelta * 100).toFixed(1)}
                    <small> pp</small>
                  </strong>
                  <p>{copy.hub.opening(opening.name, opening.color, opening.games)}</p>
                </>
              ) : fact ? (
                <>
                  <h2>{fact.value}</h2>
                  <p>
                    {fact.label}. {fact.detail}
                  </p>
                </>
              ) : (
                <>
                  <h2>{copy.hub.noFinding}</h2>
                  <p>{copy.hub.noFindingDetail}</p>
                </>
              )}
              <Link to={routes.stats.path}>{copy.hub.insights}</Link>
            </div>
            <div className="hub-clone">
              <p className="section-label">{copy.hub.clone}</p>
              {latest ? (
                <>
                  <h2>{latest.version}</h2>
                  <dl>
                    <div>
                      <dt>{copy.hub.games}</dt>
                      <dd>{latest.gamesUsed}</dd>
                    </div>
                    <div>
                      <dt>{copy.hub.created}</dt>
                      <dd>{new Date(latest.createdAt).toLocaleDateString()}</dd>
                    </div>
                  </dl>
                  <Link to={routes.versions.path}>{copy.hub.versions}</Link>
                </>
              ) : (
                <>
                  <h2>{copy.hub.noSavedClone}</h2>
                  <Link to={routes.progress.path}>{copy.hub.progress}</Link>
                </>
              )}
            </div>
          </div>
          <Link className="text-link" to="/?import=1">
            {copy.hub.importAgain}
          </Link>
        </>
      )}
    </section>
  )
}
