import { comparePositions } from './positions'
import { linkKey } from './rows'
import type { Category, Tables, Task, TaskCategory, View } from './types'

export const isDone = (task: Task) => task.progress === 100
export const isStarted = (task: Task) => task.progress > 0 && task.progress < 100

export const findCategories = (tables: Tables): Category[] =>
  Object.values(tables.categories)
    .filter((category) => !category.deleted)
    .sort(comparePositions)

export const findLinks = (tables: Tables, categoryId: string): TaskCategory[] =>
  Object.values(tables.taskCategories)
    .filter((link) => link.categoryId === categoryId && !link.deleted && tables.tasks[link.taskId]?.deleted === false)
    .sort(comparePositions)

export function findTasks(tables: Tables, view: View): Task[] {
  if (view !== 'all' && view !== 'started') return findLinks(tables, view).map((link) => tables.tasks[link.taskId])
  const tasks = Object.values(tables.tasks)
    .filter((task) => !task.deleted)
    .sort(comparePositions)
  return view === 'started' ? tasks.filter(isStarted) : tasks
}

export const isInCategory = (tables: Tables, taskId: string, categoryId: string) =>
  tables.taskCategories[linkKey(taskId, categoryId)]?.deleted === false

export const countOpen = (tables: Tables, view: View) => findTasks(tables, view).filter((task) => !isDone(task)).length

/** A category removed on another device falls back to all tasks. */
export const resolveView = (tables: Tables, view: View): View =>
  view === 'started' || tables.categories[view]?.deleted === false ? view : 'all'
