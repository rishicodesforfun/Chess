import { errorMessage } from '../../content/errors'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { cancelCloneJob, getCloneStatus, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useImport } from '../../state/ImportContext'
import { useToast } from '../../state/ToastContext'
import type { CloneJobStatus, CloneStage } from '../../types'
import './progress.css'

const STAGES: Array<{ id: CloneStage; label: string }> = [
  { id: 'fetching_games', label: copy.ProgressPage.fetchingGames },
  { id: 'analysing', label: copy.ProgressPage.analysing },
  { id: 'training', label: copy.ProgressPage.trainingYourClone },
  { id: 'ready', label: copy.ProgressPage.ready },
]

export function ProgressPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { username: ctxUsername, isMockMode } = useActiveUser()
  const { pushToast } = useToast()
  const { markImported } = useImport()
  const [factsPaused, setFactsPaused] = useState(false)

  const stateUser = (location.state as { username?: string } | null)?.username
  const username = stateUser || ctxUsername

  const [status, setStatus] = useState<CloneJobStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [factIndex, setFactIndex] = useState(0)
  const [mockStep, setMockStep] = useState(0)

  useEffect(() => {
    if (!username) return
    let cancelled = false

    const runPoll = async (step: number) => {
      try {
        const next = await getCloneStatus(username, step)
        if (cancelled) return
        setStatus(next)
        if (['analysing', 'training', 'ready'].includes(next.stage)) markImported(username)
        if (next.stage === 'ready') {
          try {
            localStorage.removeItem('playyourself.job.v1')
          } catch {
            /* Optional marker. */
          }
        }
        setError(next.stage === 'failed' ? (next.error ?? copy.ProgressPage.jobFailed) : null)
      } catch (err) {
        if (cancelled) return
        setError(errorMessage(err, copy.ProgressPage.unableToCheckProgress))
      }
    }

    void runPoll(mockStep)
    if (status?.stage === 'ready' || status?.stage === 'failed') {
      return () => {
        cancelled = true
      }
    }

    const timer = window.setInterval(() => {
      const nextStep = isMockMode ? Math.min(3, mockStep + 1) : mockStep
      if (isMockMode && nextStep !== mockStep) setMockStep(nextStep)
      void runPoll(nextStep)
    }, 1500)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [username, status?.stage, isMockMode, mockStep, markImported])

  useEffect(() => {
    const factsCount = status?.facts.length ?? 0
    if (factsCount <= 1 || factsPaused) return
    const timer = window.setInterval(() => {
      setFactIndex((idx) => (idx + 1) % factsCount)
    }, 8000)
    return () => window.clearInterval(timer)
  }, [status?.facts.length, factsPaused])

  if (!username) {
    return (
      <section className="progress-wrap">
        <div className="card">
          <h1 style={{ marginTop: 0 }}>{copy.ProgressPage.noImportInProgress}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {copy.ProgressPage.enterALichessUsernameOnTheOnboarding}
          </p>
          <Link to={routes.home.path} className="btn btn-primary">
            {copy.ProgressPage.goToOnboarding}
          </Link>
        </div>
      </section>
    )
  }

  const currentIdx = STAGES.findIndex((s) => s.id === status?.stage)
  const percent = status?.percent ?? 0
  const activeFact =
    status && status.facts.length > 0 ? status.facts[factIndex % status.facts.length] : null

  const handleCancel = async () => {
    try {
      await cancelCloneJob(username)
      try {
        localStorage.removeItem('playyourself.job.v1')
      } catch {
        /* Optional marker. */
      }
      pushToast(copy.ProgressPage.cloneJobCancelled, 'info')
      navigate(routes.home.path)
    } catch (err) {
      pushToast(errorMessage(err, copy.ProgressPage.couldNotCancelJob), 'error')
    }
  }

  const handleRetry = async () => {
    setError(null)
    setMockStep(0)
    try {
      const restarted = await startCloneJob(username, 'lichess')
      setStatus(restarted)
    } catch (err) {
      setError(errorMessage(err, copy.ProgressPage.retryFailed))
    }
  }

  return (
    <section className="progress-wrap" aria-label={copy.ProgressPage.importAndTrainingProgress}>
      {status?.stage !== 'ready' && status?.stage !== 'failed' && (
        <p className="banner banner-info" role="status">
          {copy.background}
        </p>
      )}
      <div
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
      >
        <div>
          <h1 style={{ margin: 0 }}>
            {copy.ProgressPage.buildingCloneFor}
            {username}
          </h1>
          <p style={{ margin: 'var(--space-1) 0 0', color: 'var(--text-secondary)' }}>
            {status?.message ?? copy.ProgressPage.connectingToLocalBackend}
          </p>
        </div>

        <ol className="stepper">
          {STAGES.map((stage, idx) => {
            const cls =
              status?.stage === 'ready' || idx < currentIdx
                ? 'is-done'
                : idx === currentIdx
                  ? 'is-active'
                  : ''
            return (
              <li
                key={stage.id}
                aria-current={idx === currentIdx ? 'step' : undefined}
                className={`step-item ${cls}`}
              >
                {idx + 1}
                {copy.ProgressPage.text}
                {stage.label}
              </li>
            )
          })}
        </ol>

        {status && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 'var(--text-xs)',
                marginBottom: 'var(--space-1)',
              }}
            >
              <span>{copy.ProgressPage.progress}</span>
              <span className="tabular-nums">
                {percent}
                {copy.ProgressPage.text2}
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={copy.ProgressPage.cloneTrainingProgress}
            >
              <div className="progress-fill" style={{ transform: `scaleX(${percent / 100})` }} />
            </div>
          </div>
        )}

        {activeFact && (
          <div className="fact-box">
            {status && status.facts.length > 1 && (
              <button className="btn btn-ghost" onClick={() => setFactsPaused((value) => !value)}>
                {factsPaused ? 'Resume facts' : 'Pause facts'}
              </button>
            )}
            <div className="fact-label">
              {copy.ProgressPage.whileYouWait}
              {activeFact.label}
            </div>
            <p className="fact-value tabular-nums">{activeFact.value}</p>
            {activeFact.detail && (
              <p
                style={{
                  margin: 'var(--space-1) 0 0',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--text-secondary)',
                }}
              >
                {activeFact.detail}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="banner banner-danger" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary" onClick={() => void handleRetry()}>
              {copy.ProgressPage.retry}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          {status?.stage === 'ready' ? (
            <Link to={`${routes.play.path}?mode=clone`} className="btn btn-primary">
              {copy.ProgressPage.playYourClone}
            </Link>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => void handleCancel()}>
              {copy.ProgressPage.cancel}
            </button>
          )}
          <Link to={routes.stats.path} className="btn btn-ghost">
            {copy.ProgressPage.viewStats}
          </Link>
        </div>
      </div>
    </section>
  )
}
