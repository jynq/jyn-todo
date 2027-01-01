import { create } from 'zustand'

import type { TranslationKey } from '../i18n/translate'
import type { View } from '../domain/types'

export interface Notice {
  id: number
  text: TranslationKey
  values?: Record<string, string>
  action: TranslationKey
  undo: () => void
}

interface UiState {
  view: View
  byPriority: boolean
  doneOpen: boolean
  editedTaskId: string | null
  notice: Notice | null
}

const initialState: UiState = { view: 'all', byPriority: false, doneOpen: false, editedTaskId: null, notice: null }

export const useUi = create<UiState>(() => initialState)

export const resetUi = () => useUi.setState(initialState)
export const openView = (view: View) => useUi.setState({ view, editedTaskId: null, doneOpen: false })
export const editTask = (editedTaskId: string | null) => useUi.setState({ editedTaskId })

let noticeId = 0
export const showNotice = (notice: Omit<Notice, 'id'>) => useUi.setState({ notice: { ...notice, id: ++noticeId } })
export const hideNotice = (id: number) =>
  useUi.setState(({ notice }) => (notice?.id === id ? { notice: null } : {}))
