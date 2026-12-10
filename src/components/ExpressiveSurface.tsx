import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis'
import { LazyMotion, domAnimation, m, cubicBezier } from 'motion/react'
import { useReducedMotion } from './useReducedMotion'

// eslint-disable-next-line react-refresh/only-export-components
export const mirrorEase = [0.22, 1, 0.36, 1] as const

export function ExpressiveSurface({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ autoRaf: true, duration: 0.8, easing: cubicBezier(...mirrorEase) })
    return () => lenis.destroy()
  }, [reduced])
  return (
    <LazyMotion features={domAnimation}>
      <m.div
        initial={{ opacity: reduced ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0.08 : 0.32, ease: mirrorEase }}
      >
        {children}
      </m.div>
    </LazyMotion>
  )
}
