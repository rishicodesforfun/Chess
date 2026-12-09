import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="card" style={{ maxWidth: '520px', margin: 'var(--space-8) auto' }}>
      <h1 style={{ marginTop: 0 }}>Page not found</h1>
      <p style={{ color: 'var(--text-secondary)' }}>
        That route does not exist. Return to onboarding or open the chessboard.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
        <Link to="/" className="btn btn-primary">
          Onboarding
        </Link>
        <Link to="/play" className="btn btn-secondary">
          Play board
        </Link>
      </div>
    </section>
  )
}
