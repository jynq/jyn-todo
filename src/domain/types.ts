export type Priority = 1 | 2 | 3

export interface Synced {
  position: string
  deleted: boolean
  /** Edit time of every field in milliseconds, used to merge changes from two devices. */
  fieldDates: Record<string, number>
}

export interface Task extends Synced {
  id: string
  title: string
  note: string
  priority: Priority
  progress: number
  previousProgress: number
}

export interface Category extends Synced {
  id: string
  name: string
}

/** Puts a task in a category. Its position is the order of the task in that category only. */
export interface TaskCategory extends Synced {
  taskId: string
  categoryId: string
}

export interface Tables {
  tasks: Record<string, Task>
  categories: Record<string, Category>
  taskCategories: Record<string, TaskCategory>
}

export type TableName = keyof Tables
export type Row<Name extends TableName = TableName> = Tables[Name][string]

/** Parents come first, because links refer to tasks and categories. */
export const tableNames = ['tasks', 'categories', 'taskCategories'] as const

export const titleLimit = 500
export const noteLimit = 20000
export const nameLimit = 100

/** 'all', 'started' or the id of a category. */
export type View = string
