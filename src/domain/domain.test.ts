import { describe, expect, it } from 'vitest'

import { fromColumns, toColumns } from '../sync/columns'
import { parseEntry } from './entry'
import { comparePositions, moveRow } from './positions'
import { changeRow, mergeRows } from './rows'
import type { Category, TaskCategory } from './types'

const createCategory = (id: string, position: string, date = 1): Category => ({
  id,
  name: id,
  position,
  deleted: false,
  fieldDates: { name: date, position: date, deleted: date },
})

describe('parseEntry', () => {
  it('reads marks at the end of the line in any order', () => {
    expect(parseEntry('New app !1 30%')).toEqual({ title: 'New app', priority: 1, progress: 30 })
    expect(parseEntry('New app 30% !3 ')).toEqual({ title: 'New app', priority: 3, progress: 30 })
  })
  it('keeps marks that are part of the text', () => {
    expect(parseEntry('Add a 50% discount')).toEqual({ title: 'Add a 50% discount' })
    expect(parseEntry('60%')).toEqual({ title: '60%' })
  })
  it('rounds progress to tens and keeps it in range', () => {
    expect(parseEntry('a 34%').progress).toBe(30)
    expect(parseEntry('a 250%').progress).toBe(100)
  })
})

describe('mergeRows', () => {
  const base = createCategory('a', 'a0')
  it('keeps edits of different fields from both devices', () => {
    const local = changeRow<Category>(base, { name: 'local' }, 10)
    const remote = changeRow<Category>(base, { position: 'a5' }, 5)
    expect(mergeRows(local, remote)).toMatchObject({ name: 'local', position: 'a5' })
    expect(mergeRows(remote, local)).toMatchObject({ name: 'local', position: 'a5' })
  })
  it('lets the newer edit of one field win in both directions', () => {
    const older = changeRow<Category>(base, { name: 'older' }, 5)
    const newer = changeRow<Category>(base, { name: 'newer' }, 6)
    expect(mergeRows(older, newer).name).toBe('newer')
    expect(mergeRows(newer, older)).toBe(newer)
  })
  it('dates an edit after the previous one even when the clock went back', () => {
    const edited = changeRow<Category>(changeRow<Category>(base, { name: 'x' }, 100), { name: 'y' }, 50)
    expect(edited.fieldDates.name).toBe(101)
  })
})

describe('moveRow', () => {
  const rows = [createCategory('a', 'a0'), createCategory('b', 'a1'), createCategory('c', 'a2')]
  const orderAfter = (from: number, to: number, source = rows) => {
    const changed = moveRow(source, from, to)
    const order = source
      .map((row) => changed.find(({ id }) => id === row.id) ?? row)
      .sort(comparePositions)
      .map(({ id }) => id)
      .join('')
    return [order, changed.length]
  }
  it('changes only the moved row', () => {
    expect(orderAfter(0, 1)).toEqual(['bac', 1])
    expect(orderAfter(0, 2)).toEqual(['bca', 1])
    expect(orderAfter(2, 0)).toEqual(['cab', 1])
    expect(orderAfter(2, 1)).toEqual(['acb', 1])
  })
  it('gives all rows new positions when two are equal', () => {
    const equal = [createCategory('a', 'a0'), createCategory('b', 'a0'), createCategory('c', 'a1')]
    expect(orderAfter(2, 1, equal)).toEqual(['acb', 3])
  })
})

it('converts rows to columns and back', () => {
  const link: TaskCategory = { taskId: 't', categoryId: 'c', position: 'a0', deleted: false, fieldDates: { position: 1, deleted: 2 } }
  expect(toColumns(link)).toMatchObject({ task_id: 't', category_id: 'c', field_dates: { position: 1 } })
  expect(fromColumns(toColumns(link))).toEqual(link)
})
