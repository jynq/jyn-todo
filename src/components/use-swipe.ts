import { useRef, type MouseEvent, type PointerEvent } from 'react'

const startDistance = 10
const buttonWidth = 96
const completePart = 0.35
const deletePart = 0.6

interface Swipe {
  pointerId: number
  startX: number
  startY: number
  base: number
  offset: number
  active: boolean
  armed: boolean
}

interface Options {
  enabled: (event: PointerEvent<HTMLElement>) => boolean
  onRight: () => void
  onLeft: () => void
}

function slide(row: HTMLElement, offset: number, duration = 180): Promise<unknown> {
  const content = row.querySelector<HTMLElement>('.row-content')!
  const from = content.style.translate || '0px'
  content.style.translate = `${offset}px`
  if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve()
  return content
    .animate({ translate: [from, `${offset}px`] }, { duration, easing: 'ease-out' })
    .finished.catch(() => {})
}

function closeRow(row: HTMLElement) {
  delete row.dataset.open
  delete row.dataset.armed
  void slide(row, 0).then(() => {
    if (!row.dataset.open && !row.dataset.swiping) delete row.dataset.direction
  })
}

// Without this the browser treats a swipe as a fling and swallows the next tap.
const keepTouch = (event: TouchEvent) => event.preventDefault()

/** Right completes. A short left swipe uncovers the delete button and a long one deletes at once. */
export function useSwipe({ enabled, onRight, onLeft }: Options) {
  const current = useRef<Swipe | null>(null)
  const skipClick = useRef(false)

  const finish = (row: HTMLElement, committed: boolean) => {
    const swipe = current.current
    current.current = null
    if (!swipe?.active) return
    document.removeEventListener('touchmove', keepTouch)
    delete row.dataset.swiping
    skipClick.current = true
    setTimeout(() => (skipClick.current = false))
    if (committed && swipe.armed) {
      const isRight = swipe.offset > 0
      void slide(row, isRight ? row.clientWidth : -row.clientWidth, 140).then(() => {
        closeRow(row)
        if (isRight) onRight()
        else onLeft()
      })
    } else if (committed && swipe.offset < -buttonWidth / 2) {
      row.dataset.open = 'true'
      void slide(row, -buttonWidth)
    } else closeRow(row)
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (current.current || event.button || !enabled(event)) return
      const row = event.currentTarget
      document.querySelectorAll<HTMLElement>('.row[data-open]').forEach((other) => other !== row && closeRow(other))
      current.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        base: row.dataset.open ? -buttonWidth : 0,
        offset: 0,
        active: false,
        armed: false,
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const swipe = current.current
      if (!swipe || swipe.pointerId !== event.pointerId) return
      const row = event.currentTarget
      const deltaX = event.clientX - swipe.startX
      const deltaY = event.clientY - swipe.startY
      if (!swipe.active) {
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < startDistance) return
        if (Math.abs(deltaY) >= Math.abs(deltaX)) {
          current.current = null
          return
        }
        swipe.active = true
        row.dataset.swiping = 'true'
        row.setPointerCapture(event.pointerId)
        document.addEventListener('touchmove', keepTouch, { passive: false })
      }
      swipe.offset = swipe.base + deltaX
      swipe.armed = swipe.offset > row.clientWidth * completePart || swipe.offset < -row.clientWidth * deletePart
      row.dataset.direction = swipe.offset > 0 ? 'right' : 'left'
      if (swipe.armed) row.dataset.armed = 'true'
      else delete row.dataset.armed
      void slide(row, swipe.offset, 0)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (current.current?.pointerId === event.pointerId) finish(event.currentTarget, true)
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (current.current?.pointerId === event.pointerId) finish(event.currentTarget, false)
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      const row = event.currentTarget
      const isOnContent = (event.target as Element).closest('.row-content')
      if (!skipClick.current && !(row.dataset.open && isOnContent)) return
      event.stopPropagation()
      event.preventDefault()
      if (!skipClick.current) closeRow(row)
    },
  }
}
