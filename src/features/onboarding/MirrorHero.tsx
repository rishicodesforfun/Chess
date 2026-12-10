import { copy } from '../../content/copy'
import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import { Chess } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import { m, useInView } from 'motion/react'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import { useReducedMotion } from '../../components/useReducedMotion'
import { mirrorEase } from '../../components/ExpressiveSurface'

const positions = (() => {
  const chess = new Chess()
  const fens = [chess.fen()]
  for (const move of ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']) {
    chess.move(move)
    fens.push(chess.fen())
  }
  return fens
})()

function HeroBoard({ fen }: { fen: string }) {
  const element = useRef<HTMLDivElement>(null)
  const api = useRef<Api | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!element.current) return
    api.current = Chessground(element.current, {
      fen,
      viewOnly: true,
      coordinates: false,
      animation: { enabled: !reduced, duration: 180 },
      drawable: { enabled: false, visible: false },
    })
    return () => api.current?.destroy()
    // The board is created once; changes are synchronised below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    api.current?.set({ fen, animation: { enabled: !reduced, duration: 180 } })
  }, [fen, reduced])
  return <div className="hero-board" ref={element} />
}

export function MirrorHero() {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)
  const [step, setStep] = useState(0)
  const [faded, setFaded] = useState(false)
  const element = useRef<HTMLDivElement>(null)
  const inView = useInView(element, { amount: 0.1 })
  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  useEffect(() => {
    if (paused || reduced || !visible || !inView) return
    let reset: ReturnType<typeof setTimeout> | undefined
    const timer = setTimeout(
      () => {
        if (step === positions.length - 1) {
          setFaded(true)
          reset = setTimeout(() => {
            setStep(0)
            setFaded(false)
          }, 200)
        } else setStep((value) => value + 1)
      },
      step === positions.length - 1 ? 2400 : 900,
    )
    return () => {
      clearTimeout(timer)
      clearTimeout(reset)
    }
  }, [step, paused, reduced, visible, inView])
  const fen = reduced ? positions.at(-1)! : positions[step]
  return (
    <div className="mirror-hero" ref={element}>
      <div className="mirror-kicker">
        <span>{copy.presentation.yOU}</span>
        <span className="mirror-divider" />
        <span>{copy.presentation.yOURCLONE}</span>
      </div>
      <m.div
        className="mirror-boards"
        animate={{ opacity: faded && !reduced ? 0 : 1 }}
        transition={{ duration: 0.2, ease: mirrorEase }}
      >
        <div
          className="hero-board-frame"
          role="img"
          aria-label={copy.presentation.illustrativeOpeningAfterWhiteAndBlackDevelopTheir}
        >
          <HeroBoard fen={fen} />
        </div>
        <div className="hero-reflection" aria-hidden="true">
          <HeroBoard fen={fen} />
        </div>
      </m.div>
      <div className="hero-board-caption">
        <span>{copy.presentation.illustrativeOpening}</span>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={reduced}
          onClick={() => {
            setPaused((value) => !value)
            setFaded(false)
          }}
        >
          {reduced ? 'Static preview' : paused ? 'Resume animation' : 'Pause animation'}
        </button>
      </div>
    </div>
  )
}
