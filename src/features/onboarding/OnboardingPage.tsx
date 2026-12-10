import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, startCloneJob } from '../../api/client'
import { useActiveUser } from '../../state/ActiveUserContext'
import type { SitePlatform } from '../../types'
import { validateOnboardingForm } from './validation'
import { m } from 'motion/react'
import { ExpressiveSurface, mirrorEase } from '../../components/ExpressiveSurface'
import { useReducedMotion } from '../../components/useReducedMotion'
import { MirrorHero } from './MirrorHero'
import './onboarding.css'

export function OnboardingPage() {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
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
      try { localStorage.setItem('playyourself.job.v1', result.normalizedUsername) } catch { /* Job continues without a saved marker. */ }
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
    <ExpressiveSurface><section className="landing-page" aria-label={copy.OnboardingPage.onboarding}>
      <div className="landing-hero">
      <div className="landing-entry">
        <p className="eyebrow">A FAMILIAR OPPONENT. A NEW PERSPECTIVE.</p>
        <m.h1 initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0.08 : 0.64, ease: mirrorEase }}>{copy.headline}</m.h1>
        <p className="onboarding-subline">{copy.subline}</p>
      <form className="onboarding-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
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



        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Starting…' : copy.build}
          </button>
          <Link to={routes.play.path} className="text-link">
            {copy.local}
          </Link>
        </div>
      </form>
        <p className="privacy-note">{copy.privacy}</p>
      </div>
      <MirrorHero />
      </div>
      <section className="landing-how" aria-labelledby="how-title"><p className="section-label">FROM YOUR GAMES TO YOUR GAME</p><h2 id="how-title">{copy.how}</h2><ol>
        {copy.steps.map((step, index) => <li key={step}><span className="step-number">0{index + 1}</span><h3>{step}</h3><p>{['Bring in your public rated games from Lichess.', 'Your computer learns the moves you tend to make.', 'Meet your habits across the board. Find what to work on next.'][index]}</p></li>)}
      </ol></section>
      <section className="landing-preview" aria-labelledby="preview-title"><div><p className="section-label">WHAT YOU WILL SEE</p><h2 id="preview-title">Know the player<br />on the other side.</h2><p>Look beyond the result. See which openings cost you games and which mistakes keep returning.</p><span className="tag">Sample data ? layout preview</span></div>
        <div className="sample-insight"><span className="section-label">YOUR OPENING HABITS</span><strong>Find your<br />turning points.</strong><div className="sample-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div><p>Your own opening loss rates will appear here after import.</p><span>Opening ? Insight ? Next move</span></div>
      </section>
      <footer className="landing-footer"><Link to={routes.about.path}>About &amp; licence</Link><span>Local by design. Open by choice.</span><span>GPL-3.0</span></footer>
    </section></ExpressiveSurface>
  )
}
