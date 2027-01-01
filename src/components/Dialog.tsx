import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'

import { useTranslate } from '../i18n/translate'
import { CloseIcon } from './icons'

interface Props {
  title: string
  className: string
  modal: boolean
  onClose: () => void
  children: ReactNode
}

/** Mounted means open. A modal one also closes with the back gesture, Escape and a tap outside. */
export function Dialog({ title, className, modal, onClose, children }: Props) {
  const translate = useTranslate()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    if (modal) element.showModal()
    else element.show()
    return () => element.close()
  }, [modal])
  const close = () => dialog.current?.close()
  const closeFromBackdrop = (event: MouseEvent) => {
    if (!modal || event.target !== dialog.current) return
    const { left, right, top, bottom } = dialog.current.getBoundingClientRect()
    const { clientX, clientY } = event
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) close()
  }
  return (
    <dialog
      ref={dialog}
      className={`dialog ${className}`}
      aria-label={title}
      onClick={closeFromBackdrop}
      onKeyDown={(event) => event.key === 'Escape' && !modal && close()}
      onClose={() => !dialog.current?.open && onClose()}>
      <header>
        <h2>{title}</h2>
        <button type="button" className="icon-button" aria-label={translate('close')} onClick={close}>
          <CloseIcon />
        </button>
      </header>
      {children}
    </dialog>
  )
}
