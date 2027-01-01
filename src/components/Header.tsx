import type { ReactNode } from 'react'

import { useTranslate } from '../i18n/translate'
import { toggleTheme } from '../theme/theme'
import { ThemeIcon } from './icons'

export function Header({ children }: { children?: ReactNode }) {
  const translate = useTranslate()
  return (
    <header className="header">
      <a className="author-logo" href="https://jyn.com.pl/" aria-label={translate('authorPage')}>
        <span>&lt;</span>JYN<span>/&gt;</span>
      </a>
      <strong className="app-logo">Todo</strong>
      <button
        type="button"
        className="icon-button"
        aria-label={translate('theme')}
        title={translate('theme')}
        onClick={(event) => toggleTheme(event.currentTarget)}>
        <ThemeIcon />
      </button>
      {children}
    </header>
  )
}
