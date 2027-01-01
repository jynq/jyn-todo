import { writeStorage } from '../store/browser-storage'

type Theme = 'light' | 'dark'

const storageKey = 'jyn-todo-theme'
const revealDuration = 450

const readTheme = (): Theme => {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const themeColors: Record<Theme, string> = { light: '#ffffff', dark: '#0b0f19' }

export function applyThemeColor() {
  if (!document.documentElement.dataset.theme) return
  const color = themeColors[readTheme()]
  document.querySelectorAll('meta[name="theme-color"]').forEach((element) => element.setAttribute('content', color))
}

/** The new theme uncovers itself with a circle that grows from the clicked button. */
export function toggleTheme(origin: Element) {
  const root = document.documentElement
  const theme: Theme = readTheme() === 'dark' ? 'light' : 'dark'
  const update = () => {
    root.dataset.theme = theme
    applyThemeColor()
  }
  writeStorage(storageKey, theme)
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  const { left, top, width, height } = origin.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document
    .startViewTransition(update)
    .ready.then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: revealDuration, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {})
}
