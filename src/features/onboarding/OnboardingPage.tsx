import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { SitePlatform } from '../../types'
import { validateOnboardingForm } from './validation'
import './onboarding.css'

export function OnboardingPage() {
  const navigate = useNavigate()
  const { username: savedUsername, setUsername } = useActiveUser()

  const [input, setInput] = useState(savedUsername)
  const [platform, setPlatform] = useState<SitePlatform>('lichess')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitError(null)

    const result = validateOnboardingForm(input, platform)
    if (!result.valid) {
      setFieldError(result.error)
      return
    }
    setFieldError(null)
    setSubmitting(true)

    try {
      await startCloneJob(result.normalizedUsername, platform)
      setUsername(result.normalizedUsername)
      navigate('/progress', { state: { username: result.normalizedUsername } })
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message)
      } else {
        setSubmitError('Unexpected error starting clone job.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="onboarding-wrap" aria-label="Onboarding">
      <div className="onboarding-pitch">
        <h1>Play against a clone of yourself</h1>
        <div className="pitch-lines">
          <p style={{ margin: 0 }}>1. Fetch your rated Lichess games locally to this computer.</p>
          <p style={{ margin: 0 }}>2. Fine-tune a human-like Maia model on your actual moves.</p>
          <p style={{ margin: 0 }}>
            3. Play your clone and spot the openings and blunders costing you games.
          </p>
        </div>
      </div>

      <form className="card onboarding-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div>
          <span className="form-label">Chess site</span>
          <div className="site-picker" role="radiogroup" aria-label="Chess site">
            <button
              type="button"
              role="radio"
              aria-checked={platform === 'lichess'}
              className={`site-option${platform === 'lichess' ? ' is-selected' : ''}`}
              onClick={() => setPlatform('lichess')}
            >
              <strong>Lichess</strong>
              <span className="site-meta">Public rated games</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={false}
              disabled
              className="site-option"
              title="Chess.com support is planned after Day 10"
            >
              <strong>Chess.com</strong>
              <span className="site-meta">Coming soon</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="username-input" className="form-label">
            Lichess username
          </label>
          <input
            id="username-input"
            name="username"
            type="text"
            className="input"
            placeholder="e.g. DrNykterstein"
            autoComplete="username"
            value={input}
            aria-invalid={fieldError !== null}
            aria-describedby={fieldError ? 'username-error' : undefined}
            onChange={(e) => {
              setInput(e.target.value)
              if (fieldError) setFieldError(null)
            }}
          />
          {fieldError && (
            <p id="username-error" className="field-error" role="alert">
              {fieldError}
            </p>
          )}
        </div>

        {submitError && (
          <div className="banner banner-danger" role="alert">
            <span>{submitError}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Starting…' : 'Build my clone'}
          </button>
          <Link to="/play" className="btn btn-secondary">
            Open local board
          </Link>
        </div>
      </form>
    </section>
  )
}
