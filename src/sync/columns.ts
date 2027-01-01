import type { Row } from '../domain/types'

type Json = Record<string, unknown>

const toColumn = (field: string) => field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
const toField = (column: string) => column.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
const renameKeys = (object: Json, rename: (key: string) => string) =>
  Object.fromEntries(Object.entries(object).map(([key, value]) => [rename(key), value]))

export function toColumns(row: Row): Json {
  return { ...renameKeys(row as unknown as Json, toColumn), field_dates: renameKeys(row.fieldDates, toColumn) }
}

export function fromColumns(columns: Json): Row {
  return {
    ...renameKeys(columns, toField),
    fieldDates: renameKeys(columns.field_dates as Json, toField),
  } as unknown as Row
}
