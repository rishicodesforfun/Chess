import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { cancelCloneJob, getCloneStatus, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useToast } from '../../state/ToastContext'
import type { CloneJobStatus, CloneStage } from '../../types'
import './progress.css'

const STAGES: Array<{ id: CloneStage; label: string }> = [
  { id: 'fetching_games', label: 'Fetching games' },
  { id: 'analysing', label: 'Analysing' },
  { id: 'training', label: 'Training your clone' },
  { id: 'ready', label: 'Ready' },
]

export function ProgressPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { username: ctxUsername, isMockMode } = useActiveUser()
  const { pushToast } = useToast()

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
        setError(next.stage === 'failed' ? (next.error ?? 'Job failed.') : null)
      } catch (err) {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Unable to check progress.')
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
  }, [username, status?.stage, isMockMode, mockStep])

  useEffect(() => {
    const factsCount = status?.facts.length ?? 0
    if (factsCount <= 1) return
    const timer = window.setInterval(() => {
      setFactIndex((idx) => (idx + 1) % factsCount)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [status?.facts.length])

  if (!username) {
    return (
      <section className="progress-wrap">
        <div className="card">
          <h1 style={{ marginTop: 0 }}>No import in progress</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Enter a Lichess username on the onboarding page to start building your clone.
          </p>
          <Link to="/" className="btn btn-primary">
            Go to onboarding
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
      pushToast('Clone job cancelled.', 'info')
      navigate('/')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not cancel job.', 'error')
    }
  }

  const handleRetry = async () => {
    setError(null)
    setMockStep(0)
    try {
      const restarted = await startCloneJob(username, 'lichess')
      setStatus(restarted)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.')
    }
  }

  return (
    <section className="progress-wrap" aria-label="Import and training progress">
      <div
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Building clone for {username}</h1>
          <p style={{ margin: 'var(--space-1) 0 0', color: 'var(--text-secondary)' }}>
            {status?.message ?? 'Connecting to local backend…'}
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
              <li key={stage.id} className={`step-item ${cls}`}>
                {idx + 1}. {stage.label}
              </li>
            )
          })}
        </ol>

        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 'var(--text-xs)',
              marginBottom: 'var(--space-1)',
            }}
          >
            <span>Progress</span>
            <span className="tabular-nums">{percent}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Clone training progress"
          >
            <div className="progress-fill" style={{ width: `${percent}%` }} />
          </div>
        </div>

        {activeFact && (
          <div className="fact-box" aria-live="polite">
            <div className="fact-label">While you wait · {activeFact.label}</div>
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
              Retry
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          {status?.stage === 'ready' ? (
            <Link to="/play?mode=clone" className="btn btn-primary">
              Play your clone
            </Link>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => void handleCancel()}>
              Cancel
            </button>
          )}
          <Link to="/stats" className="btn btn-ghost">
            View stats
          </Link>
        </div>
      </div>
    </section>
  )
}
