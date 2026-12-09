export function AboutPage() {
  return (
    <section
      style={{
        maxWidth: '680px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
      }}
      aria-label="About and licence"
    >
      <div className="card">
        <h1 style={{ marginTop: 0 }}>About Play Yourself</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Play Yourself is a local-first chess app that downloads your rated games, fine-tunes a
          human-like model on your moves, and lets you play against past and current versions of
          yourself.
        </p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: 'var(--text-lg)' }}>Privacy &amp; local storage</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Your games, SQLite database, Stockfish evaluation cache, and fine-tuned model weights stay
          on this computer. No games are uploaded to any third-party cloud service.
        </p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: 'var(--text-lg)' }}>Licence &amp; credits</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Licensed under{' '}
          <strong>GNU General Public License v3.0 or later (GPL-3.0-or-later)</strong>.
        </p>
        <ul
          style={{
            margin: 0,
            paddingLeft: 'var(--space-5)',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          <li>
            <strong>@lichess-org/chessground</strong> — interactive chessboard UI (GPL-3.0-or-later)
          </li>
          <li>
            <strong>chess.js</strong> — move generation and rule validation (BSD-2-Clause)
          </li>
          <li>
            <strong>Maia</strong> — open-weight human-like chess neural network
          </li>
          <li>
            <strong>Stockfish</strong> — open-source chess engine used for blunder detection
            (GPL-3.0)
          </li>
        </ul>
      </div>
    </section>
  )
}
