import { startTransition, useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../base/motion.js'
import { TextReveal } from './textReveal.js'

/** Smooth new replies while keeping history and background persistence immediate. */
export const usePacedText = (
  content: string,
  streaming: boolean,
  immediate: boolean,
  animateOnMount: boolean
) => {
  const reducedMotion = useReducedMotion()
  const [reveal] = useState(() => new TextReveal(content, streaming || animateOnMount))
  const [visible, setVisible] = useState(reveal.visible)
  const frame = useRef(0)
  const latest = useRef({ content, streaming })
  latest.current = { content, streaming }

  const cancel = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])
  const flush = useCallback(() => {
    cancel()
    reveal.update(latest.current.content, latest.current.streaming, true)
    setVisible(reveal.visible)
  }, [cancel, reveal])
  const schedule = useCallback(() => {
    if (frame.current) {
      return
    }
    let lastRender = 0
    const draw = (now: number) => {
      if (now - lastRender >= 24 && reveal.advance(now)) {
        lastRender = now
        const next = reveal.visible
        startTransition(() => setVisible(next))
      }
      frame.current = reveal.pending ? requestAnimationFrame(draw) : 0
    }
    frame.current = requestAnimationFrame(draw)
  }, [reveal])

  useEffect(() => {
    reveal.update(content, streaming, immediate || reducedMotion || document.hidden)
    setVisible(reveal.visible)
    if (reveal.pending) {
      schedule()
    } else {
      cancel()
    }
  }, [content, streaming, immediate, reducedMotion, reveal, schedule, cancel])
  useEffect(() => cancel, [cancel])

  const active = streaming || visible !== content
  useEffect(() => {
    if (!active) {
      return
    }
    const onVisibilityChange = () => {
      if (document.hidden) {
        flush()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [active, flush])

  // Cancellation and reduced motion take effect in the same render.
  return immediate || reducedMotion ? content : visible
}
