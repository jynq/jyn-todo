import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { CSSProperties } from 'react'

import { isDone } from '../domain/queries'
import type { Priority, Task } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { changeTask, deleteTask, toggleDone } from '../store/actions'
import { editTask, useUi } from '../store/ui-store'
import { CheckIcon, GripIcon, PriorityIcon, RestoreIcon, TrashIcon } from './icons'
import { priorityKeys } from './priorities'
import { ProgressSlider } from './ProgressSlider'
import { useIsPhone } from './use-media'
import { useSwipe } from './use-swipe'

interface Props {
  task: Task
  categoryNames: string[]
  sortable: boolean
}

export function TaskRow({ task, categoryNames, sortable }: Props) {
  const translate = useTranslate()
  const isPhone = useIsPhone()
  const isEdited = useUi((state) => state.editedTaskId === task.id)
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !sortable,
    data: { type: 'task', name: task.title },
    attributes: { roleDescription: translate('reorder') },
  })
  const swipe = useSwipe({
    enabled: (event) => {
      const target = event.target as Element
      if (target.closest('.grip, .row-delete')) return false
      return isPhone || (event.pointerType === 'touch' && !target.closest('input'))
    },
    onRight: () => toggleDone(task.id),
    onLeft: () => deleteTask(task.id),
  })
  const done = isDone(task)
  const priorityLabel = `${translate('priority')}: ${translate(priorityKeys[task.priority])}`

  return (
    <li
      ref={setNodeRef}
      className={['row', done && 'row-done', isEdited && 'row-edited', isDragging && 'row-dragged'].filter(Boolean).join(' ')}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...swipe}>
      <div className="row-under row-complete" aria-hidden="true">
        {done ? <RestoreIcon /> : <CheckIcon />}
        <span className="before-armed">{translate(done ? 'restore' : 'complete')}</span>
        <span className="when-armed">{translate(done ? 'restored' : 'completed')}</span>
      </div>
      <div className="row-under row-delete">
        <button type="button" aria-label={`${translate('deleteTask')}: ${task.title}`} onClick={() => deleteTask(task.id)}>
          <TrashIcon />
          {translate('delete')}
        </button>
      </div>
      <div className="row-content">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="grip"
          {...attributes}
          {...listeners}
          disabled={!sortable}
          aria-label={`${translate('reorder')}: ${task.title}`}>
          <GripIcon />
        </button>
        <button
          type="button"
          className="ring"
          role="checkbox"
          aria-checked={done ? true : task.progress > 0 ? 'mixed' : false}
          aria-label={`${translate('complete')}: ${task.title}`}
          style={{ '--progress': task.progress } as CSSProperties}
          onClick={() => toggleDone(task.id)}>
          <span>{done && <CheckIcon />}</span>
        </button>
        <button type="button" className="row-text" onClick={() => editTask(task.id)}>
          <span className="row-title">{task.title}</span>
          {task.note && <span className="row-note">{task.note}</span>}
          {categoryNames.length > 0 && <span className="row-categories">{categoryNames.join(' · ')}</span>}
        </button>
        <button
          type="button"
          className="priority-button"
          aria-label={priorityLabel}
          title={priorityLabel}
          onClick={() => changeTask(task.id, { priority: ((task.priority % 3) + 1) as Priority })}>
          <PriorityIcon priority={task.priority} />
        </button>
        <ProgressSlider
          taskId={task.id}
          progress={task.progress}
          label={`${translate('progress')}: ${task.title}`}
          tapOnly={isPhone}
        />
        <button
          type="button"
          className="icon-button row-trash"
          aria-label={`${translate('deleteTask')}: ${task.title}`}
          onClick={() => deleteTask(task.id)}>
          <TrashIcon />
        </button>
      </div>
    </li>
  )
}
