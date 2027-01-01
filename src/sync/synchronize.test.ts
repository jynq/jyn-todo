import { beforeEach, expect, it } from 'vitest'

import { mergeRows, rowKey } from '../domain/rows'
import type { Row, TableName } from '../domain/types'
import { addTask, changeTask } from '../store/actions'
import { closeData, openData, useData } from '../store/data-store'
import type { Remote } from './remote'
import { splitBatches, synchronize } from './synchronize'

function createServer() {
  const stored: Record<TableName, Map<string, Row>> = { tasks: new Map(), categories: new Map(), taskCategories: new Map() }
  const remote: Remote = {
    push: async (table, rows) =>
      rows.map((row) => {
        const existing = stored[table].get(rowKey(row))
        const merged = existing ? mergeRows(existing, row) : row
        stored[table].set(rowKey(row), merged)
        return merged
      }),
    pull: async (table) => [...stored[table].values()],
  }
  return { remote, stored }
}

const readTask = (id: string) => useData.getState().tables.tasks[id]
const countPending = () => Object.keys(useData.getState().pending).length

function onDevice<Result>(owner: string, work: () => Result): Result {
  openData(owner)
  return work()
}

beforeEach(() => closeData({ erase: true }))

it('moves changes between two devices', async () => {
  const { remote } = createServer()
  const id = onDevice('phone', () => addTask('app', 'all')!)
  expect(countPending()).toBe(1)
  await synchronize(remote)
  expect(countPending()).toBe(0)
  await onDevice('computer', () => synchronize(remote))
  expect(readTask(id).title).toBe('app')
})

it('keeps an edit made while the previous one was being sent', async () => {
  const { remote, stored } = createServer()
  const id = onDevice('phone', () => addTask('app', 'all')!)
  const slow: Remote = {
    ...remote,
    push: async (table, rows) => {
      const answer = await remote.push(table, rows)
      if (readTask(id).note === '') changeTask(id, { note: 'written meanwhile' })
      return answer
    },
  }
  await synchronize(slow)
  expect(readTask(id).note).toBe('written meanwhile')
  expect(countPending()).toBe(1)
  await synchronize(remote)
  expect(stored.tasks.get(id)).toMatchObject({ note: 'written meanwhile' })
  expect(countPending()).toBe(0)
})

it('keeps changes for later when the server cannot be reached', async () => {
  const { remote } = createServer()
  const id = onDevice('phone', () => addTask('app', 'all')!)
  const broken: Remote = { ...remote, push: () => Promise.reject(new Error('offline')) }
  await expect(synchronize(broken)).rejects.toThrow()
  expect(readTask(id).title).toBe('app')
  expect(countPending()).toBe(1)
})

it('ignores an answer that arrives after the account was changed', async () => {
  const { remote } = createServer()
  onDevice('phone', () => addTask('private', 'all'))
  await synchronize(remote)
  const late: Remote = {
    ...remote,
    pull: async (table) => {
      openData('other')
      return remote.pull(table)
    },
  }
  await synchronize(late)
  expect(useData.getState().tables.tasks).toEqual({})
})

it('splits large changes into batches', () => {
  const rows = Array.from({ length: 5 }, (_, index) => ({ id: String(index), note: 'x'.repeat(100) })) as unknown as Row[]
  expect(splitBatches(rows, 300).map((batch) => batch.length)).toEqual([2, 2, 1])
  expect(splitBatches(rows, 10)).toHaveLength(5)
  expect(splitBatches([])).toEqual([])
})
