import { useEffect, useState, type RefObject } from 'react'
import { hasOpenDismissLayer } from '../../platform/dismissal.js'
import { useSearchPanel } from '../search/searchPanelState.js'
import { useMobileSider } from './mobileSiderState.js'

/** 代码块、宽表格和附件条优先使用自己的横向滚动。 */
const ownsHorizontalScroll = (target: Element, frame: HTMLElement) => {
  for (let el: Element | null = target; el && el !== frame; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) {
      return true
    }
  }
  return false
}

export const useDrawerSwipe = (ref: RefObject<HTMLDivElement>, mobile: boolean) => {
  const [dragging, setDragging] = useState(false)
  useEffect(() => {
    const frame = ref.current
    if (!mobile || !frame) {
      return
    }
    let gesture:
      | {
          x: number
          y: number
          open: boolean
          start: number
          width: number
          offset: number
          lastX: number
          lastTime: number
          velocity: number
          locked: boolean
        }
      | undefined

    const finish = (commit: boolean) => {
      if (gesture?.locked) {
        if (commit && useMobileSider.getState().open === gesture.open) {
          const velocity = performance.now() - gesture.lastTime < 100 ? gesture.velocity : 0
          const flick = Math.abs(gesture.offset - gesture.start) >= 32 && Math.abs(velocity) > 0.55
          const open = flick ? velocity > 0 : gesture.offset > gesture.width / 2
          useMobileSider.setState({ open })
        }
        frame.style.removeProperty('--drawer-progress')
        delete frame.dataset.dragging
        setDragging(false)
      }
      gesture = undefined
    }
    const start = (event: TouchEvent) => {
      finish(false)
      const target = event.target
      if (
        event.touches.length !== 1 ||
        !(target instanceof Element) ||
        hasOpenDismissLayer() ||
        useSearchPanel.getState().entry ||
        target.closest(
          'input, textarea, select, [contenteditable="true"], a, [data-searching="true"]'
        ) ||
        window.getSelection()?.toString() ||
        ownsHorizontalScroll(target, frame)
      ) {
        return
      }
      const main = frame.querySelector('main')
      const drawer = frame.querySelector<HTMLElement>('[data-history-drawer]')
      if (!main || !drawer) {
        return
      }
      const { clientX: x, clientY: y } = event.touches[0]
      const offset = main.getBoundingClientRect().left - frame.getBoundingClientRect().left
      gesture = {
        x,
        y,
        open: useMobileSider.getState().open,
        width: drawer.offsetWidth,
        start: offset,
        offset,
        lastX: x,
        lastTime: performance.now(),
        velocity: 0,
        locked: false,
      }
    }
    const move = (event: TouchEvent) => {
      if (!gesture) {
        return
      }
      if (
        event.touches.length !== 1 ||
        !event.cancelable ||
        useMobileSider.getState().open !== gesture.open
      ) {
        finish(false)
        return
      }
      const x = event.touches[0].clientX
      const dx = x - gesture.x
      const dy = event.touches[0].clientY - gesture.y
      if (!gesture.locked) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) {
          return
        }
        if (Math.abs(dx) < Math.abs(dy) * 1.3 || (gesture.open ? dx >= 0 : dx <= 0)) {
          finish(false)
          return
        }
        gesture.locked = true
        frame.dataset.dragging = 'true'
        setDragging(true)
      }
      event.preventDefault()
      const now = performance.now()
      gesture.velocity = (x - gesture.lastX) / Math.max(1, now - gesture.lastTime)
      gesture.lastX = x
      gesture.lastTime = now
      gesture.offset = Math.max(0, Math.min(gesture.width, gesture.start + dx))
      frame.style.setProperty('--drawer-progress', String(gesture.offset / gesture.width))
    }
    const end = () => finish(true)
    const cancel = () => finish(false)
    frame.addEventListener('touchstart', start, { passive: true })
    frame.addEventListener('touchmove', move, { passive: false })
    frame.addEventListener('touchend', end)
    frame.addEventListener('touchcancel', cancel)
    window.addEventListener('resize', cancel)
    return () => {
      cancel()
      frame.removeEventListener('touchstart', start)
      frame.removeEventListener('touchmove', move)
      frame.removeEventListener('touchend', end)
      frame.removeEventListener('touchcancel', cancel)
      window.removeEventListener('resize', cancel)
    }
  }, [ref, mobile])
  return dragging
}
