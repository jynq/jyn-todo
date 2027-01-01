import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'

import { setProgress } from '../store/actions'

interface Props {
  taskId: string
  progress: number
  label: string
  /** On a phone a row is swiped sideways, so its bar reacts to taps and is never dragged. */
  tapOnly?: boolean
}

export function ProgressSlider({ taskId, progress, label, tapOnly = false }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<number | null>(null)
  const value = draft ?? progress

  // React reports every step of a drag as a change. The native event comes once, at the end.
  useEffect(() => {
    const element = input.current
    const commit = () => {
      setDraft(null)
      setProgress(taskId, Number(element?.value))
    }
    element?.addEventListener('change', commit)
    return () => element?.removeEventListener('change', commit)
  }, [taskId])

  const tap = (event: MouseEvent) => {
    const { left, width } = input.current!.getBoundingClientRect()
    const tapped = Math.max(0, Math.min(100, Math.ceil(((event.clientX - left) / width) * 10) * 10))
    setProgress(taskId, tapped === 10 && progress === 10 ? 0 : tapped)
  }

  return (
    <div className={tapOnly ? 'progress progress-tap' : 'progress'} onClick={tapOnly ? tap : undefined}>
      <span>
        <input
          ref={input}
          type="range"
          step={10}
          value={value}
          aria-label={label}
          aria-valuetext={`${value}%`}
          style={{ '--progress': value } as CSSProperties}
          onChange={(event) => setDraft(Number(event.target.value))}
        />
      </span>
      <output>{value}%</output>
    </div>
  )
}
