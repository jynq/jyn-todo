import { parseEntry } from '../domain/entry'
import { lastPosition, moveRow } from '../domain/positions'
import { findCategories, findLinks, findTasks, isDone } from '../domain/queries'
import { changeRow, linkKey } from '../domain/rows'
import { nameLimit, type Category, type Synced, type Task, type TaskCategory, type View } from '../domain/types'
import { commitRows, useData } from './data-store'
import { openView, showNotice, useUi } from './ui-store'

const readTables = () => useData.getState().tables

type NewFields<RowType extends Synced> = Omit<RowType, 'id' | 'taskId' | 'categoryId' | 'fieldDates'>
const datesOf = <RowType extends Synced>(fields: NewFields<RowType>) =>
  changeRow<Synced>({ ...fields, fieldDates: {} }, fields).fieldDates

export function addTask(text: string, view: View): string | null {
  const entry = parseEntry(text)
  if (!entry.title) return null
  const fields: NewFields<Task> = {
    title: entry.title,
    note: '',
    priority: entry.priority ?? 2,
    progress: entry.progress ?? 0,
    previousProgress: 0,
    position: lastPosition(Object.values(readTables().tasks)),
    deleted: false,
  }
  const id = crypto.randomUUID()
  commitRows('tasks', [{ id, ...fields, fieldDates: datesOf<Task>(fields) }])
  if (readTables().categories[view]) setInCategory(id, view, true)
  return id
}

export function changeTask(id: string, fields: Partial<Pick<Task, 'title' | 'note' | 'priority'>>) {
  commitRows('tasks', [changeRow<Task>(readTables().tasks[id], fields)])
}

export function setProgress(id: string, progress: number) {
  const task = readTables().tasks[id]
  if (!task || task.progress === progress) return
  const before = { progress: task.progress, previousProgress: task.previousProgress }
  const completes = progress === 100
  commitRows('tasks', [changeRow<Task>(task, completes ? { progress, previousProgress: task.progress } : { progress })])
  if (!completes && !isDone(task)) return
  showNotice({
    text: completes ? 'completed' : 'restored',
    action: completes ? 'undoCompleted' : 'undo',
    undo: () => commitRows('tasks', [changeRow<Task>(readTables().tasks[id], before)]),
  })
}

export function toggleDone(id: string) {
  const task = readTables().tasks[id]
  if (task) setProgress(id, isDone(task) ? task.previousProgress : 100)
}

export function deleteTask(id: string) {
  const task = readTables().tasks[id]
  if (!task) return
  commitRows('tasks', [changeRow<Task>(task, { deleted: true })])
  useUi.setState(({ editedTaskId }) => (editedTaskId === id ? { editedTaskId: null } : {}))
  showNotice({
    text: 'deleted',
    action: 'undo',
    undo: () => commitRows('tasks', [changeRow<Task>(readTables().tasks[id], { deleted: false })]),
  })
}

export function setInCategory(taskId: string, categoryId: string, included: boolean) {
  const { taskCategories } = readTables()
  const link = taskCategories[linkKey(taskId, categoryId)]
  if (!link && !included) return
  const fields = {
    deleted: !included,
    position: included
      ? lastPosition(Object.values(taskCategories).filter((other) => other.categoryId === categoryId))
      : link.position,
  }
  commitRows('taskCategories', [
    link
      ? changeRow<TaskCategory>(link, fields)
      : { taskId, categoryId, ...fields, fieldDates: datesOf<TaskCategory>(fields) },
  ])
}

export function dropInCategory(taskId: string, categoryId: string) {
  const { categories, taskCategories } = readTables()
  if (taskCategories[linkKey(taskId, categoryId)]?.deleted === false) return
  setInCategory(taskId, categoryId, true)
  showNotice({
    text: 'addedTo',
    values: { name: categories[categoryId].name },
    action: 'undo',
    undo: () => setInCategory(taskId, categoryId, false),
  })
}

export function moveTask(view: View, taskId: string, targetId: string) {
  const tables = readTables()
  const open = (task: Task) => !isDone(task)
  if (view === 'all') {
    const tasks = findTasks(tables, view).filter(open)
    const index = (id: string) => tasks.findIndex((task) => task.id === id)
    if (index(taskId) >= 0 && index(targetId) >= 0) commitRows('tasks', moveRow(tasks, index(taskId), index(targetId)))
  } else {
    const links = findLinks(tables, view).filter((link) => open(tables.tasks[link.taskId]))
    const index = (id: string) => links.findIndex((link) => link.taskId === id)
    if (index(taskId) >= 0 && index(targetId) >= 0)
      commitRows('taskCategories', moveRow(links, index(taskId), index(targetId)))
  }
}

export function addCategory(text: string): string | null {
  const name = text.trim().slice(0, nameLimit)
  if (!name) return null
  const fields: NewFields<Category> = {
    name,
    position: lastPosition(Object.values(readTables().categories)),
    deleted: false,
  }
  const id = crypto.randomUUID()
  commitRows('categories', [{ id, ...fields, fieldDates: datesOf<Category>(fields) }])
  return id
}

export const renameCategory = (id: string, name: string) =>
  commitRows('categories', [changeRow<Category>(readTables().categories[id], { name })])

export function moveCategory(id: string, targetIndex: number) {
  const categories = findCategories(readTables())
  const index = categories.findIndex((category) => category.id === id)
  if (index < 0 || targetIndex < 0 || targetIndex >= categories.length || index === targetIndex) return
  commitRows('categories', moveRow(categories, index, targetIndex))
}

export function deleteCategory(id: string) {
  commitRows('categories', [changeRow<Category>(readTables().categories[id], { deleted: true })])
  openView('all')
  showNotice({
    text: 'categoryDeleted',
    action: 'undo',
    undo: () => {
      commitRows('categories', [changeRow<Category>(readTables().categories[id], { deleted: false })])
      openView(id)
    },
  })
}
