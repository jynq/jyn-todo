import { useState } from 'react'

import { findCategories, isInCategory } from '../domain/queries'
import { noteLimit, titleLimit, type Task } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { changeTask, deleteTask, setInCategory, setProgress } from '../store/actions'
import { useData } from '../store/data-store'
import { editTask, useUi } from '../store/ui-store'
import { Dialog } from './Dialog'
import { CheckIcon, PriorityIcon } from './icons'
import { NewCategoryForm } from './NewCategoryForm'
import { NoticeToast } from './NoticeToast'
import { priorities, priorityKeys } from './priorities'
import { ProgressSlider } from './ProgressSlider'
import { useIsPhone } from './use-media'

const quickProgress = [0, 30, 60, 100]

function EditorFields({ task }: { task: Task }) {
  const translate = useTranslate()
  const tables = useData((state) => state.tables)
  const [titleDraft, setTitleDraft] = useState<string | null>(null)
  const changeTitle = (value: string) => {
    const title = value.replace(/\s*\n\s*/g, ' ')
    setTitleDraft(title)
    if (title.trim()) changeTask(task.id, { title: title.trim() })
  }
  return (
    <>
      <label className="field">
        {translate('name')}
        <textarea
          rows={1}
          value={titleDraft ?? task.title}
          maxLength={titleLimit}
          enterKeyHint="done"
          onChange={(event) => changeTitle(event.target.value)}
          onBlur={() => setTitleDraft(null)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            event.currentTarget.blur()
          }}
        />
      </label>
      <label className="field">
        {translate('note')}
        <textarea
          className="note"
          rows={6}
          value={task.note}
          maxLength={noteLimit}
          onChange={(event) => changeTask(task.id, { note: event.target.value })}
        />
      </label>
      <fieldset>
        <legend>{translate('progress')}</legend>
        <ProgressSlider taskId={task.id} progress={task.progress} label={translate('progress')} />
        <div className="options">
          {quickProgress.map((progress) => (
            <button
              key={progress}
              type="button"
              aria-pressed={task.progress === progress}
              onClick={() => setProgress(task.id, progress)}>
              {progress}%
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{translate('priority')}</legend>
        <div className="options">
          {priorities.map((priority) => (
            <button
              key={priority}
              type="button"
              aria-pressed={task.priority === priority}
              onClick={() => changeTask(task.id, { priority })}>
              <PriorityIcon priority={priority} />
              {translate(priorityKeys[priority])}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{translate('categories')}</legend>
        <div className="chips">
          {findCategories(tables).map(({ id, name }) => {
            const included = isInCategory(tables, task.id, id)
            return (
              <button
                key={id}
                type="button"
                aria-pressed={included}
                onClick={() => setInCategory(task.id, id, !included)}>
                {included && <CheckIcon />}
                {name}
              </button>
            )
          })}
        </div>
        <NewCategoryForm onAdded={(id) => setInCategory(task.id, id, true)} />
      </fieldset>
      <button type="button" className="delete-button" onClick={() => deleteTask(task.id)}>
        {translate('deleteTask')}
      </button>
    </>
  )
}

export function TaskEditor() {
  const translate = useTranslate()
  const isPhone = useIsPhone()
  const editedTaskId = useUi((state) => state.editedTaskId)
  const task = useData((state) => state.tables.tasks[editedTaskId ?? ''])
  if (!task || task.deleted) return null
  return (
    <Dialog
      key={isPhone ? 'phone' : 'computer'}
      title={translate('editTask')}
      className="editor"
      modal={isPhone}
      onClose={() => editTask(null)}>
      <EditorFields key={task.id} task={task} />
      {isPhone && <NoticeToast />}
    </Dialog>
  )
}
