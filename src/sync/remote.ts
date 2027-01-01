import type { Row, TableName } from '../domain/types'
import { supabase } from '../account/supabase'
import { fromColumns, toColumns } from './columns'

export class RemoteError extends Error {
  constructor(readonly reason: 'offline' | 'denied' | 'failed') {
    super(reason)
  }
}

export interface Remote {
  push: (table: TableName, rows: Row[]) => Promise<Row[]>
  pull: (table: TableName) => Promise<Row[]>
}

const pageSize = 1000
const tables = {
  tasks: {
    name: 'tasks',
    key: 'id',
    columns: 'id,title,note,priority,progress,previous_progress,position,deleted,field_dates',
  },
  categories: { name: 'categories', key: 'id', columns: 'id,name,position,deleted,field_dates' },
  taskCategories: {
    name: 'task_categories',
    key: 'task_id,category_id',
    columns: 'task_id,category_id,position,deleted,field_dates',
  },
} satisfies Record<TableName, { name: string; key: string; columns: string }>

interface Answer {
  data: unknown
  error: { code?: string } | null
  status: number
}

function readAnswer({ data, error, status }: Answer): Row[] {
  if (error) throw new RemoteError(status === 0 ? 'offline' : error.code === '42501' ? 'denied' : 'failed')
  return (data as Record<string, unknown>[]).map(fromColumns)
}

async function requireSession() {
  if (!supabase) throw new RemoteError('failed')
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new RemoteError('offline')
  return supabase
}

export const supabaseRemote: Remote = {
  async push(table, rows) {
    const client = await requireSession()
    const { name, key, columns } = tables[table]
    return readAnswer(await client.from(name).upsert(rows.map(toColumns), { onConflict: key }).select(columns))
  },
  async pull(table) {
    const client = await requireSession()
    const { name, key, columns } = tables[table]
    const rows: Row[] = []
    for (;;) {
      let query = client.from(name).select(columns)
      for (const column of key.split(',')) query = query.order(column)
      const page = readAnswer(await query.range(rows.length, rows.length + pageSize - 1))
      rows.push(...page)
      if (page.length < pageSize) return rows
    }
  },
}
