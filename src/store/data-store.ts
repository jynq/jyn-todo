import { create } from 'zustand'

import { emptyTables, mergeRows, rowKey } from '../domain/rows'
import { tableNames, type Row, type TableName, type Tables } from '../domain/types'
import { readStorage, writeStorage } from './browser-storage'

interface DataState {
  owner: string | null
  tables: Tables
  /** Rows changed on this device that the server has not confirmed, as "table/key". */
  pending: Record<string, true>
  storageFailed: boolean
}

interface SavedData {
  tables: Tables
  pending: Record<string, true>
}

export const useData = create<DataState>(() => ({ owner: null, tables: emptyTables(), pending: {}, storageFailed: false }))

const storageKey = (owner: string) => `jyn-todo-data-${owner}`
export const pendingKey = (table: TableName, row: Row) => `${table}/${rowKey(row)}`

function parseData(text: string | null): SavedData {
  try {
    const data = JSON.parse(text ?? '') as SavedData
    return { tables: { ...emptyTables(), ...data.tables }, pending: data.pending ?? {} }
  } catch {
    return { tables: emptyTables(), pending: {} }
  }
}

let saveTimer: ReturnType<typeof setTimeout> | undefined

export function saveNow() {
  if (saveTimer === undefined) return
  clearTimeout(saveTimer)
  saveTimer = undefined
  const { owner, tables, pending } = useData.getState()
  if (owner) useData.setState({ storageFailed: !writeStorage(storageKey(owner), JSON.stringify({ tables, pending })) })
}

const scheduleSave = () => {
  saveTimer ??= setTimeout(saveNow, 250)
}

export function openData(owner: string) {
  saveNow()
  useData.setState({ owner, ...parseData(readStorage(storageKey(owner))) })
}

export function closeData({ erase }: { erase: boolean }) {
  saveNow()
  const { owner } = useData.getState()
  if (owner && erase) writeStorage(storageKey(owner), null)
  useData.setState({ owner: null, tables: emptyTables(), pending: {} })
}

function putRows(tables: Tables, table: TableName, rows: Row[]): Tables {
  return { ...tables, [table]: { ...tables[table], ...Object.fromEntries(rows.map((row) => [rowKey(row), row])) } }
}

const changeListeners = new Set<() => void>()
export function onLocalChange(listener: () => void) {
  changeListeners.add(listener)
  return () => void changeListeners.delete(listener)
}

/** Saves rows changed by the person and marks them for sending. */
export function commitRows<Name extends TableName>(table: Name, rows: Row<Name>[]) {
  if (!rows.length) return
  useData.setState(({ tables, pending }) => ({
    tables: putRows(tables, table, rows),
    pending: { ...pending, ...Object.fromEntries(rows.map((row) => [pendingKey(table, row), true as const])) },
  }))
  scheduleSave()
  changeListeners.forEach((listener) => listener())
}

export function receiveRows(table: TableName, rows: Row[]) {
  const local = useData.getState().tables[table]
  const changed = rows.flatMap((row) => {
    const current = local[rowKey(row)] as Row | undefined
    const merged = current ? mergeRows(current, row) : row
    return merged === current ? [] : [merged]
  })
  if (!changed.length) return
  useData.setState(({ tables }) => ({ tables: putRows(tables, table, changed) }))
  scheduleSave()
}

/** A sent row that was not edited meanwhile is replaced by the version that the server stored. */
export function confirmRows(table: TableName, sent: Row[], stored: Row[]) {
  const { tables, pending } = useData.getState()
  const unchanged = new Set(sent.filter((row) => tables[table][rowKey(row)] === row).map(rowKey))
  const remaining = { ...pending }
  for (const row of stored) if (unchanged.has(rowKey(row))) delete remaining[pendingKey(table, row)]
  useData.setState({
    tables: putRows(
      tables,
      table,
      stored.filter((row) => unchanged.has(rowKey(row))),
    ),
    pending: remaining,
  })
  receiveRows(
    table,
    stored.filter((row) => !unchanged.has(rowKey(row))),
  )
  scheduleSave()
}

/** Another tab of this browser saved its data. */
export function receiveFromTab(event: StorageEvent) {
  const { owner } = useData.getState()
  if (!owner || event.key !== storageKey(owner) || !event.newValue) return
  const data = parseData(event.newValue)
  for (const table of tableNames) receiveRows(table, Object.values(data.tables[table]))
  useData.setState(({ pending }) => ({ pending: { ...pending, ...data.pending } }))
}
