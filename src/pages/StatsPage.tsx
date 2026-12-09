interface StatsPageProps {
  onGoToPlay: () => void
}

export function StatsPage({ onGoToPlay }: StatsPageProps) {
  return (
    <section className="placeholder-page" aria-label="Player statistics">
      <div className="placeholder-card">
        <p className="eyebrow">Coming in Days 3 &amp; 9</p>
        <h1>Player Stats &amp; Blunder Patterns</h1>
        <p className="placeholder-copy">
          This route is reserved for your Lichess opening loss table, termination breakdown, and
          recurring blunder patterns once the local FastAPI backend and SQLite cache are connected.
        </p>
        <div className="placeholder-actions">
          <button type="button" className="primary-button" onClick={onGoToPlay}>
            Back to board
          </button>
        </div>
      </div>
    </section>
  )
}
