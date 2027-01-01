import { useState } from 'react'

import { nameLimit } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { addCategory } from '../store/actions'

export function NewCategoryForm({ onAdded }: { onAdded: (id: string) => void }) {
  const translate = useTranslate()
  const [name, setName] = useState('')
  return (
    <form
      className="new-category"
      onSubmit={(event) => {
        event.preventDefault()
        const id = addCategory(name)
        if (!id) return
        setName('')
        onAdded(id)
      }}>
      <input
        value={name}
        maxLength={nameLimit}
        enterKeyHint="done"
        placeholder={`+ ${translate('newCategory')}`}
        aria-label={translate('newCategory')}
        onChange={(event) => setName(event.target.value)}
      />
    </form>
  )
}
