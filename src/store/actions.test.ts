import { beforeEach, expect, it } from 'vitest'

import { findCategories, findTasks } from '../domain/queries'
import {
  addCategory,
  addTask,
  deleteCategory,
  deleteTask,
  dropInCategory,
  moveTask,
  setInCategory,
  setProgress,
  toggleDone,
} from './actions'
import { closeData, openData, useData } from './data-store'
import { useUi } from './ui-store'

const tables = () => useData.getState().tables
const titles = (view: string) => findTasks(tables(), view).map(({ title }) => title)
const undo = () => useUi.getState().notice!.undo()

beforeEach(() => {
  closeData({ erase: true })
  openData('test')
})

it('keeps a separate order in every category', () => {
  const ideas = addCategory('Ideas')!
  const android = addCategory('Android')!
  const [first, second] = [addTask('first', ideas)!, addTask('second', ideas)!]
  setInCategory(first, android, true)
  setInCategory(second, android, true)
  moveTask(ideas, second, first)
  expect(titles(ideas)).toEqual(['second', 'first'])
  expect(titles(android)).toEqual(['first', 'second'])
  expect(titles('all')).toEqual(['first', 'second'])
})

it('returns to the previous progress after undo and after restoring', () => {
  const id = addTask('app 60%', 'all')!
  toggleDone(id)
  expect(tables().tasks[id].progress).toBe(100)
  undo()
  expect(tables().tasks[id].progress).toBe(60)
  setProgress(id, 100)
  toggleDone(id)
  expect(tables().tasks[id].progress).toBe(60)
})

it('deletes a task from every list and brings it back with its categories', () => {
  const ideas = addCategory('Ideas')!
  const id = addTask('app', ideas)!
  deleteTask(id)
  expect([titles('all'), titles(ideas)]).toEqual([[], []])
  undo()
  expect([titles('all'), titles(ideas)]).toEqual([['app'], ['app']])
})

it('adds a dropped task to a category without removing it from others', () => {
  const ideas = addCategory('Ideas')!
  const later = addCategory('Later')!
  const id = addTask('app', ideas)!
  dropInCategory(id, later)
  expect([titles(ideas), titles(later)]).toEqual([['app'], ['app']])
  undo()
  expect(titles(later)).toEqual([])
})

it('keeps tasks of a deleted category', () => {
  const ideas = addCategory('Ideas')!
  addTask('app', ideas)
  deleteCategory(ideas)
  expect(findCategories(tables())).toEqual([])
  expect(titles('all')).toEqual(['app'])
  undo()
  expect(titles(ideas)).toEqual(['app'])
})
