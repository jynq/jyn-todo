import { useState } from 'react'

import { nameLimit, type Category } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { deleteCategory, moveCategory, renameCategory } from '../store/actions'
import { LeftIcon, RightIcon, TrashIcon } from './icons'
import { useIsPhone } from './use-media'

interface Props {
  category: Category
  index: number
  count: number
}

export function CategoryHead({ category, index, count }: Props) {
  const translate = useTranslate()
  const isPhone = useIsPhone()
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    const name = draft?.trim()
    if (name && name !== category.name) renameCategory(category.id, name)
    setDraft(null)
  }
  const moveButton = (target: number, key: 'categoryEarlier' | 'categoryLater') => (
    <button
      type="button"
      className="icon-button"
      disabled={target < 0 || target >= count}
      aria-label={translate(key)}
      title={translate(key)}
      onClick={() => moveCategory(category.id, target)}>
      {key === 'categoryEarlier' ? <LeftIcon /> : <RightIcon />}
    </button>
  )
  return (
    <>
      <h1 className="category-name">
        <input
          value={draft ?? category.name}
          maxLength={nameLimit}
          enterKeyHint="done"
          aria-label={translate('category')}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        />
      </h1>
      {isPhone && moveButton(index - 1, 'categoryEarlier')}
      {isPhone && moveButton(index + 1, 'categoryLater')}
      <button
        type="button"
        className="icon-button"
        aria-label={translate('deleteCategory')}
        title={translate('deleteCategory')}
        onClick={() => deleteCategory(category.id)}>
        <TrashIcon />
      </button>
    </>
  )
}
