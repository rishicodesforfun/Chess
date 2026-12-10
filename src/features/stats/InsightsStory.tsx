import { useEffect, useRef } from 'react'
import { animate, m, useInView } from 'motion/react'
import { Link } from 'react-router-dom'
import { ExpressiveSurface, mirrorEase } from '../../components/ExpressiveSurface'
import { MiniBoard } from '../../components/MiniBoard'
import { useReducedMotion } from '../../components/useReducedMotion'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
import type { BlunderExample, PlayerStatsResponse } from '../../types'

function Count({ value, decimals = 0, unit }: { value: number; decimals?: number; unit?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const visible = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!ref.current || !visible || reduced) return
    const animation = animate(0, value, {
      duration: 0.8,
      ease: mirrorEase,
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = n.toFixed(decimals)
      },
    })
    return () => animation.stop()
  }, [value, decimals, visible, reduced])
  return (
    <div className="story-metric">
      <span className="sr-only">
        {value.toFixed(decimals)} {unit}
      </span>
      <span ref={ref} aria-hidden="true">
        {value.toFixed(decimals)}
      </span>
      {unit && (
        <span className="story-unit" aria-hidden="true">
          {unit}
        </span>
      )}
    </div>
  )
}

function Bars({ rows }: { rows: { label: string; value: number; unit?: string }[] }) {
  const max = Math.max(...rows.map((row) => row.value), 1)
  return (
    <dl className="story-bars">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>
            <span className="story-bar-track" aria-hidden="true">
              <i style={{ transform: `scaleX(${row.value / max})` }} />
            </span>
            <span className="mono">
              {row.value.toFixed(row.unit === '%' ? 1 : 0)}
              {row.unit}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function InsightsStory({
  stats,
  onExample,
}: {
  stats: PlayerStatsResponse
  onExample: (example: BlunderExample) => void
}) {
  const reduced = useReducedMotion()
  const opening = [...stats.openings]
    .filter((row) => row.games >= 10 && row.lossDelta > 0)
    .sort((a, b) => b.lossDelta - a.lossDelta)[0]
  const pattern = [...stats.blunders].sort((a, b) => b.gameCount - a.gameCount)[0]
  const lossTotal =
    stats.losses.timeForfeit +
    stats.losses.checkmate +
    stats.losses.resignation +
    stats.losses.other
  const reveal = {
    initial: { opacity: reduced ? 1 : 0, y: reduced ? 0 : 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.1 },
    transition: { duration: reduced ? 0.08 : 0.8, ease: mirrorEase },
  }
  return (
    <ExpressiveSurface>
      <div className="insights-story">
        <m.section className="story-moment" {...reveal} aria-labelledby="opening-moment">
          <p className="section-label">01 / 03 · {copy.mirror.openingMoment}</p>
          <h2 id="opening-moment">
            {opening ? copy.mirror.openingHeadline : copy.mirror.noOpeningHeadline}
          </h2>
          {opening ? (
            <>
              <Count value={opening.lossDelta * 100} decimals={1} unit="pp" />
              <p className="story-sentence">
                {copy.mirror.openingSentence(
                  opening.name,
                  opening.color,
                  (opening.lossDelta * 100).toFixed(1),
                  opening.games,
                )}
              </p>
              <Bars
                rows={[
                  { label: opening.name, value: opening.lossRate * 100, unit: '%' },
                  {
                    label: 'Your overall loss rate',
                    value: stats.overallLossRate * 100,
                    unit: '%',
                  },
                ]}
              />
            </>
          ) : (
            <p className="story-sentence">{copy.mirror.noOpeningDetail}</p>
          )}
          <Link to={`${routes.stats.path}?view=table#openings`} className="btn btn-primary">
            {copy.mirror.inspectOpenings}
          </Link>
        </m.section>
        <m.section className="story-moment" {...reveal} aria-labelledby="time-moment">
          <p className="section-label">02 / 03 · {copy.mirror.clockMoment}</p>
          <h2 id="time-moment">{copy.mirror.clockHeadline}</h2>
          <Count value={stats.losses.timeForfeit} unit="games" />
          <p className="story-sentence">
            {copy.mirror.timeSentence(stats.losses.timeForfeit, lossTotal)}
          </p>
          <Bars
            rows={[
              {
                label: 'Lost on time · fine position',
                value: stats.losses.timeForfeitFinePosition,
              },
              { label: 'Lost on time · bad position', value: stats.losses.timeForfeitBadPosition },
            ]}
          />
          <Link to={`${routes.stats.path}?view=table#losses`} className="btn btn-primary">
            {copy.mirror.inspectLosses}
          </Link>
        </m.section>
        <m.section
          className="story-moment story-pattern"
          {...reveal}
          aria-labelledby="pattern-moment"
        >
          <div>
            <p className="section-label">03 / 03 · {copy.mirror.patternMoment}</p>
            <h2 id="pattern-moment">{pattern ? pattern.label : copy.mirror.noPatternHeadline}</h2>
            {pattern ? (
              <>
                <Count value={pattern.gameCount} unit="games" />
                <p className="story-sentence">
                  {copy.mirror.patternSentence(pattern.description, pattern.gameCount)}
                </p>
                {pattern.earlySignal && (
                  <p className="tag tag-warning">{copy.StatsPage.earlySignalSmallSample}</p>
                )}
                <Bars
                  rows={[
                    { label: 'Opening', value: pattern.byPhase.opening },
                    { label: 'Middlegame', value: pattern.byPhase.middlegame },
                    { label: 'Endgame', value: pattern.byPhase.endgame },
                  ]}
                />
              </>
            ) : (
              <p className="story-sentence">{copy.mirror.noPatternDetail}</p>
            )}
            {pattern?.examples[0] ? (
              <button className="btn btn-primary" onClick={() => onExample(pattern.examples[0])}>
                {copy.mirror.inspectPositions}
              </button>
            ) : (
              <Link to={`${routes.stats.path}?view=table#patterns`} className="btn btn-primary">
                {copy.mirror.inspectPatterns}
              </Link>
            )}
            <p className="story-note">{copy.mirror.drillsSoon}</p>
          </div>
          {pattern?.examples[0] && (
            <figure className="story-example">
              <MiniBoard
                fen={pattern.examples[0].fen}
                label={`Example of ${pattern.label} at move ${pattern.examples[0].moveNumber}`}
              />
              <figcaption>
                {copy.mirror.fromYourGames} · {pattern.examples[0].gameId}
                {copy.presentation.move} {pattern.examples[0].moveNumber}
              </figcaption>
            </figure>
          )}
        </m.section>
      </div>
    </ExpressiveSurface>
  )
}
