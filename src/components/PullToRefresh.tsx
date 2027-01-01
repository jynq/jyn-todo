import { useEffect, useRef, useState } from 'react'

import { useTranslate, type TranslationKey } from '../i18n/translate'
import { requestSync, useSync } from '../sync/sync-service'
import { RefreshIcon } from './icons'
import { statusKeys } from './sync-status'

const startDistance = 6
const armDistance = 64
const maxDistance = 96
const shortestRun = 500
const errorDuration = 3000

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

/** The page itself does not scroll, so the browser has no pull to refresh of its own here. */
export function PullToRefresh() {
  const translate = useTranslate()
  const indicator = useRef<HTMLDivElement>(null)
  const isAvailable = useSync(({ status }) => status !== 'local')
  const [message, setMessage] = useState<TranslationKey | null>(null)

  useEffect(() => {
    const element = indicator.current
    const area = element?.parentElement
    if (!isAvailable || !element || !area) return
    let start: { x: number; y: number } | null = null
    let distance = 0
    let isBusy = false

    const show = (phase: 'pulling' | 'running' | 'error' | null, pull: number) => {
      if (phase) element.dataset.phase = phase
      else delete element.dataset.phase
      element.toggleAttribute('data-armed', phase === 'pulling' && pull >= armDistance)
      element.style.setProperty('--pull', `${pull}px`)
    }
    const run = async () => {
      isBusy = true
      show('running', armDistance)
      await Promise.all([requestSync(), wait(shortestRun)])
      const { status } = useSync.getState()
      if (status === 'offline' || status === 'denied' || status === 'failed') {
        setMessage(statusKeys[status])
        show('error', armDistance)
        await wait(errorDuration)
      }
      show(null, 0)
      await wait(200)
      setMessage(null)
      isBusy = false
    }
    const handleStart = (event: TouchEvent) => {
      const target = event.target as Element
      const isScrolled = [...area.querySelectorAll('.rows, .nav')].some(
        (part) => part.scrollTop > 0 && (part.contains(target) || part.matches('.rows')),
      )
      const isTaken = isBusy || isScrolled || event.touches.length > 1 || target.closest('dialog, input, select, .grip')
      start = isTaken ? null : { x: event.touches[0].clientX, y: event.touches[0].clientY }
      distance = 0
    }
    const handleMove = (event: TouchEvent) => {
      if (!start) return
      const deltaX = event.touches[0].clientX - start.x
      const deltaY = event.touches[0].clientY - start.y
      if (!distance && (deltaY < 0 || Math.abs(deltaX) > deltaY)) {
        start = null
        return
      }
      if (event.cancelable) event.preventDefault()
      if (!distance && deltaY < startDistance) return
      distance = Math.max(1, Math.min(maxDistance, (deltaY - startDistance) * 0.6))
      show('pulling', distance)
    }
    const handleEnd = (event: TouchEvent) => {
      if (!start || !distance) return
      start = null
      if (event.type === 'touchend' && distance >= armDistance) void run()
      else show(null, 0)
    }
    area.addEventListener('touchstart', handleStart, { passive: true })
    area.addEventListener('touchmove', handleMove, { passive: false })
    area.addEventListener('touchend', handleEnd)
    area.addEventListener('touchcancel', handleEnd)
    return () => {
      area.removeEventListener('touchstart', handleStart)
      area.removeEventListener('touchmove', handleMove)
      area.removeEventListener('touchend', handleEnd)
      area.removeEventListener('touchcancel', handleEnd)
    }
  }, [isAvailable])

  return (
    <div className="refresh" ref={indicator} role="status">
      <div>{message ? <p>{translate(message)}</p> : <RefreshIcon />}</div>
    </div>
  )
}
