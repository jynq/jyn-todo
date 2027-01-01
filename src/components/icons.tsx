import type { ReactNode } from 'react'

import type { Priority } from '../domain/types'

const createIcon = (content: ReactNode, size = 20) =>
  function Icon() {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        {content}
      </svg>
    )
  }

export const GripIcon = createIcon(<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth="3" />)
export const CheckIcon = createIcon(<path d="m6 12 4 4 8-8" strokeWidth="3" />, 16)
export const PlusIcon = createIcon(<path d="M12 5v14M5 12h14" />)
export const CloseIcon = createIcon(<path d="M6 6l12 12M18 6 6 18" />)
export const ChevronIcon = createIcon(<path d="m9 6 6 6-6 6" />, 16)
export const LeftIcon = createIcon(<path d="m15 6-6 6 6 6" />)
export const RightIcon = createIcon(<path d="m9 6 6 6-6 6" />)
export const TrashIcon = createIcon(<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />)
export const RestoreIcon = createIcon(<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />)
export const RefreshIcon = createIcon(<path d="M19 12a7 7 0 1 1-2-4.9M17 3v4.5h-4.5" />)
export const SettingsIcon = createIcon(<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" />)
export const ThemeIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
  </>,
)

export function PriorityIcon({ priority }: { priority: Priority }) {
  return (
    <svg className={`priority-${priority}`} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <rect
          key={index}
          className={index < 4 - priority ? 'bar' : 'bar bar-off'}
          x={4 + index * 6}
          y={14 - index * 5}
          width="4"
          height={6 + index * 5}
          rx="1"
        />
      ))}
    </svg>
  )
}
