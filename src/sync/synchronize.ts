import { tableNames, type Row } from '../domain/types'
import { confirmRows, pendingKey, receiveRows, useData } from '../store/data-store'
import type { Remote } from './remote'

const batchLimit = 400_000

/** The server takes up to 1 MB in one request, and a letter can take a few bytes. */
export function splitBatches(rows: Row[], limit = batchLimit): Row[][] {
  const batches: Row[][] = []
  let size = Infinity
  for (const row of rows) {
    const length = JSON.stringify(row).length
    if (size + length > limit) {
      batches.push([])
      size = 0
    }
    batches.at(-1)?.push(row)
    size += length
  }
  return batches
}

/** Sends local changes, then merges the server rows. Stops when the account changes meanwhile. */
export async function synchronize(remote: Remote) {
  const { owner } = useData.getState()
  const isCurrent = () => useData.getState().owner === owner
  for (const table of tableNames) {
    const { tables, pending } = useData.getState()
    const changed = (Object.values(tables[table]) as Row[]).filter((row) => pending[pendingKey(table, row)])
    for (const batch of splitBatches(changed)) {
      const stored = await remote.push(table, batch)
      if (!isCurrent()) return
      confirmRows(table, batch, stored)
    }
  }
  const pulled = await Promise.all(tableNames.map((table) => remote.pull(table)))
  if (!isCurrent()) return
  tableNames.forEach((table, index) => receiveRows(table, pulled[index]))
}
