import { routes } from '../config/routes'
import { copy } from '../content/copy'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="card" style={{ maxWidth: '520px', margin: 'var(--space-8) auto' }}>
      <h1 style={{ marginTop: 0 }}>{copy.NotFoundPage.pageNotFound}</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        {copy.NotFoundPage.thatRouteDoesNotExistReturnTo}</p>
      <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
        <Link to={routes.home.path} className="btn btn-primary">
          {copy.NotFoundPage.onboarding}</Link>
        <Link to={routes.play.path} className="btn btn-secondary">
          {copy.NotFoundPage.playBoard}</Link>
      </div>
    </section>
  )
}
