import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useEffect, useRef, useState } from 'react'

import { findCategories, findTasks, isDone, isInCategory, resolveView } from '../domain/queries'
import { titleLimit, type Task } from '../domain/types'
import { useTranslate } from '../i18n/translate'
import { addTask } from '../store/actions'
import { useData } from '../store/data-store'
import { useUi } from '../store/ui-store'
import { useSync } from '../sync/sync-service'
import { CategoryHead } from './CategoryHead'
import { ChevronIcon, PlusIcon } from './icons'
import { TaskRow } from './TaskRow'

export function TaskList() {
  const translate = useTranslate()
  const tables = useData((state) => state.tables)
  const { byPriority, doneOpen, view: openedView } = useUi()
  const isLoaded = useSync((state) => state.loaded)
  const categories = findCategories(tables)
  const view = resolveView(tables, openedView)
  const category = categories.find(({ id }) => id === view)
  const [text, setText] = useState('')
  const [addedId, setAddedId] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const tasks = findTasks(tables, view)
  const openTasks = tasks.filter((task) => !isDone(task))
  const doneTasks = tasks.filter(isDone)
  if (byPriority) openTasks.sort((first, second) => first.priority - second.priority)
  const sortable = view !== 'started' && !byPriority

  useEffect(() => {
    if (addedId) list.current?.querySelector('ul > li:last-child')?.scrollIntoView({ block: 'nearest' })
  }, [addedId])

  const renderRow = (task: Task, canSort: boolean) => (
    <TaskRow
      key={task.id}
      task={task}
      sortable={canSort}
      categoryNames={categories
        .filter(({ id }) => id !== view && isInCategory(tables, task.id, id))
        .map(({ name }) => name)}
    />
  )

  return (
    <main className="main">
      <div className="head">
        {category ? (
          <CategoryHead key={category.id} category={category} index={categories.indexOf(category)} count={categories.length} />
        ) : (
          <h1>{translate(view === 'started' ? 'started' : 'all')}</h1>
        )}
        <select
          className="sorting"
          aria-label={translate('sorting')}
          value={byPriority ? 'priority' : 'manual'}
          onChange={(event) => useUi.setState({ byPriority: event.target.value === 'priority' })}>
          <option value="manual">{translate('manualOrder')}</option>
          <option value="priority">{translate('priorityOrder')}</option>
        </select>
      </div>
      {view !== 'started' && (
        <form
          className="add"
          onSubmit={(event) => {
            event.preventDefault()
            const id = addTask(text, view)
            if (!id) return
            setText('')
            setAddedId(id)
          }}>
          <input
            value={text}
            maxLength={titleLimit}
            enterKeyHint="done"
            placeholder={translate('addHint')}
            aria-label={translate('add')}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" aria-label={translate('add')}>
            <PlusIcon />
          </button>
        </form>
      )}
      <div className="rows" ref={list} key={view}>
        {openTasks.length === 0 && <p className="empty">{translate(isLoaded ? 'empty' : 'loading')}</p>}
        <SortableContext items={openTasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          <ul>{openTasks.map((task) => renderRow(task, sortable))}</ul>
        </SortableContext>
        {doneTasks.length > 0 && (
          <section>
            <button
              type="button"
              className="done-toggle"
              aria-expanded={doneOpen}
              onClick={() => useUi.setState({ doneOpen: !doneOpen })}>
              <ChevronIcon />
              {translate('done')} ({doneTasks.length})
            </button>
            {doneOpen && <ul>{doneTasks.map((task) => renderRow(task, false))}</ul>}
          </section>
        )}
        {tasks.length > 0 && <p className="swipe-hint">{translate('swipeHint')}</p>}
      </div>
    </main>
  )
}
