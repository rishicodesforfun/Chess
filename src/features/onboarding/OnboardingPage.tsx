import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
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
      navigate(routes.progress.path, { state: { username: result.normalizedUsername } })
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message)
      } else {
        setSubmitError(copy.OnboardingPage.unexpectedErrorStartingCloneJob)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="onboarding-wrap" aria-label={copy.OnboardingPage.onboarding}>
      <div className="onboarding-pitch">
        <p className="eyebrow">{copy.OnboardingPage.playYourself}</p>
        <h1>{copy.headline}</h1>
        <p className="onboarding-subline">{copy.subline}</p>
        <h2 className="control-label">{copy.how}</h2>
        <ol className="how-it-works">
          {copy.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>

      <form className="card onboarding-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
        <div>
          <span className="form-label">{copy.OnboardingPage.chessSite}</span>
          <div className="site-picker" role="radiogroup" aria-label={copy.OnboardingPage.chessSite}>
            <button
              type="button"
              role="radio"
              aria-checked={platform === 'lichess'}
              className={`site-option${platform === 'lichess' ? ' is-selected' : ''}`}
              onClick={() => setPlatform('lichess')}
            >
              <strong>{copy.OnboardingPage.lichess}</strong>
              <span className="site-meta">{copy.OnboardingPage.publicRatedGames}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={false}
              disabled
              className="site-option"
              title={copy.OnboardingPage.chessComSupportIsPlannedAfterDay}
            >
              <strong>{copy.OnboardingPage.chessCom}</strong>
              <span className="site-meta">{copy.OnboardingPage.comingSoon}</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="username-input" className="form-label">
            {copy.OnboardingPage.lichessUsername}</label>
          <input
            id="username-input"
            name="username"
            type="text"
            className="input"
            placeholder={copy.OnboardingPage.eGDrNykterstein}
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

        <p className="privacy-note">{copy.privacy}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Starting…' : copy.build}
          </button>
          <Link to={routes.play.path} className="text-link">
            {copy.local}
          </Link>
        </div>
      </form>
    </section>
  )
}
