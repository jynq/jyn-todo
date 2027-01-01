import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type Over,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useState } from 'react'

import { CategoryNav } from '../components/CategoryNav'
import { Header } from '../components/Header'
import { SettingsIcon } from '../components/icons'
import { NoticeToast } from '../components/NoticeToast'
import { PullToRefresh } from '../components/PullToRefresh'
import { SettingsDialog } from '../components/SettingsDialog'
import { TaskEditor } from '../components/TaskEditor'
import { TaskList } from '../components/TaskList'
import { useIsPhone } from '../components/use-media'
import { findCategories, resolveView } from '../domain/queries'
import { useTranslate } from '../i18n/translate'
import { dropInCategory, moveCategory, moveTask } from '../store/actions'
import { useData } from '../store/data-store'
import { useUi } from '../store/ui-store'
import { useSync } from '../sync/sync-service'

const typeOf = (entry: Active | Over) => entry.data.current?.type as 'task' | 'category'
const nameOf = (entry: Active | Over) => entry.data.current?.name as string

/** A task can land on a category under the pointer or between tasks. A category only between categories. */
const detectCollision: CollisionDetection = (args) => {
  const only = (type: string) => args.droppableContainers.filter(({ data }) => data.current?.type === type)
  if (typeOf(args.active) === 'category') return closestCenter({ ...args, droppableContainers: only('category') })
  const categories = pointerWithin({ ...args, droppableContainers: only('category') })
  return categories.length ? categories : closestCenter({ ...args, droppableContainers: only('task') })
}

function finishDrag({ active, over }: DragEndEvent) {
  if (!over || active.id === over.id) return
  const { tables } = useData.getState()
  const activeId = String(active.id)
  const overId = String(over.id)
  if (typeOf(active) === 'task') {
    if (typeOf(over) === 'category') dropInCategory(activeId, overId)
    else moveTask(resolveView(tables, useUi.getState().view), activeId, overId)
  } else {
    const categories = findCategories(tables)
    moveCategory(
      activeId,
      categories.findIndex(({ id }) => id === overId),
    )
  }
}

export function TodoScreen() {
  const translate = useTranslate()
  const isPhone = useIsPhone()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [draggedName, setDraggedName] = useState<string | null>(null)
  const isEditing = useUi((state) => state.editedTaskId !== null)
  const needsAttention = useSync(({ status }) => status === 'denied' || status === 'failed')
  const storageFailed = useData((state) => state.storageFailed)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const announcements: Announcements = {
    onDragStart: ({ active }) => translate('dragStarted', { name: nameOf(active) }),
    onDragOver: ({ active, over }) => {
      if (!over) return undefined
      if (typeOf(over) !== typeOf(active)) return nameOf(over)
      const sortable = over.data.current?.sortable as { index: number; items: unknown[] } | undefined
      if (!sortable) return undefined
      const { index, items } = sortable
      return translate('dragMoved', { name: nameOf(active), position: index + 1, count: items.length })
    },
    onDragEnd: ({ active }) => translate('dragEnded', { name: nameOf(active) }),
    onDragCancel: () => translate('dragCancelled'),
  }

  return (
    <div className={isEditing ? 'app app-editing' : 'app'}>
      <Header>
        <button
          type="button"
          className={needsAttention ? 'icon-button needs-attention' : 'icon-button'}
          aria-label={translate('settings')}
          title={translate('settings')}
          onClick={() => setSettingsOpen(true)}>
          <SettingsIcon />
        </button>
      </Header>
      {storageFailed && (
        <p className="warning" role="alert">
          {translate('errorStorage')}
        </p>
      )}
      <div className="layout">
        <PullToRefresh />
        <DndContext
          sensors={sensors}
          collisionDetection={detectCollision}
          accessibility={{ announcements, screenReaderInstructions: { draggable: translate('dragInstructions') } }}
          onDragStart={({ active }) => setDraggedName(nameOf(active))}
          onDragCancel={() => setDraggedName(null)}
          onDragEnd={(event) => {
            setDraggedName(null)
            finishDrag(event)
          }}>
          <CategoryNav />
          <TaskList />
          <DragOverlay dropAnimation={null}>
            {draggedName && (
              <div className="dragged-area">
                <div className="dragged">{draggedName}</div>
              </div>
            )}
          </DragOverlay>
        </DndContext>
        <TaskEditor />
      </div>
      {!(isPhone && isEditing) && <NoticeToast />}
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
