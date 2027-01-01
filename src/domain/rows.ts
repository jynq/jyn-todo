import type { Row, Synced, Tables } from './types'

export const emptyTables = (): Tables => ({ tasks: {}, categories: {}, taskCategories: {} })

export const linkKey = (taskId: string, categoryId: string) => `${taskId}:${categoryId}`

export const rowKey = (row: Row) => ('taskId' in row ? linkKey(row.taskId, row.categoryId) : row.id)

type Fields<RowType extends Synced> = Partial<Omit<RowType, 'id' | 'taskId' | 'categoryId' | 'fieldDates'>>

export function changeRow<RowType extends Synced>(row: RowType, fields: Fields<RowType>, now = Date.now()): RowType {
  const fieldDates = { ...row.fieldDates }
  for (const field of Object.keys(fields)) {
    fieldDates[field] = Math.max(now, (fieldDates[field] ?? 0) + 1)
  }
  return { ...row, ...fields, fieldDates }
}

/** Keeps the newer value of every field. Returns the local object itself when nothing changes. */
export function mergeRows<RowType extends Synced>(local: RowType, remote: RowType): RowType {
  const merged = { ...local, fieldDates: { ...local.fieldDates } }
  let changed = false
  for (const [field, date] of Object.entries(remote.fieldDates)) {
    const key = field as keyof RowType
    if (date < (local.fieldDates[field] ?? 0)) continue
    if (date === local.fieldDates[field] && local[key] === remote[key]) continue
    merged[key] = remote[key]
    merged.fieldDates[field] = date
    changed = true
  }
  return changed ? merged : local
}
