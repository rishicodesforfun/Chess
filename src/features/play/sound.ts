export type MoveSoundKind = 'move' | 'capture' | 'check'

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext
  if (!Ctor) return null
  if (!audioCtx) {
    audioCtx = new Ctor()
  }
  return audioCtx
}

export function playMoveSound(kind: MoveSoundKind, enabled: boolean): void {
  if (!enabled) return
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    const now = ctx.currentTime
    const freq = kind === 'check' ? 620 : kind === 'capture' ? 280 : 390
    const duration = kind === 'check' ? 0.12 : 0.065

    osc.type = kind === 'check' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration)
  } catch {
    // Ignore audio errors when blocked by browser autoplay policy
  }
}
