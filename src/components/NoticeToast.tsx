import { useEffect } from 'react'

import { useTranslate } from '../i18n/translate'
import { hideNotice, useUi } from '../store/ui-store'

const noticeDuration = 7000

export function NoticeToast() {
  const translate = useTranslate()
  const notice = useUi((state) => state.notice)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => hideNotice(notice.id), noticeDuration)
    return () => clearTimeout(timer)
  }, [notice])
  return (
    <div className="toast-area" role="status">
      {notice && (
        <div className="toast" key={notice.id}>
          <span>{translate(notice.text, notice.values)}</span>
          <button
            type="button"
            onClick={() => {
              hideNotice(notice.id)
              notice.undo()
            }}>
            {translate(notice.action)}
          </button>
        </div>
      )}
    </div>
  )
}
