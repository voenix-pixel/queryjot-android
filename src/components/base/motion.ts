import { useEffect, useState, useSyncExternalStore } from 'react'

export const SURFACE_EXIT_MS = 180
let media: MediaQueryList | undefined
const listeners = new Set<() => void>()
const getMedia = () => (media ??= window.matchMedia('(prefers-reduced-motion: reduce)'))
const notify = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    getMedia().addEventListener('change', notify)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      getMedia().removeEventListener('change', notify)
    }
  }
}

export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => getMedia().matches,
    () => false
  )

/** Retain a closing surface briefly; reopening cancels the pending unmount. */
export const usePresence = (open: boolean) => {
  const reducedMotion = useReducedMotion()
  const [retained, setRetained] = useState(open)
  useEffect(() => {
    if (open) {
      setRetained(true)
      return
    }
    if (reducedMotion) {
      setRetained(false)
      return
    }
    const timer = setTimeout(() => setRetained(false), SURFACE_EXIT_MS)
    return () => clearTimeout(timer)
  }, [open, reducedMotion])
  return open || retained
}
