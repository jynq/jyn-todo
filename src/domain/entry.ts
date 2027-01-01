import { titleLimit, type Priority } from './types'

export interface Entry {
  title: string
  progress?: number
  priority?: Priority
}

/** Reads "New app !1 30%": marks at the end of the line set the priority and the progress. */
export function parseEntry(text: string): Entry {
  const entry: Entry = { title: text.trim() }
  for (;;) {
    const match = entry.title.match(/^(.*\S)\s+(?:(\d{1,3})%|!([1-3]))$/s)
    if (!match) break
    if (match[2]) entry.progress = Math.min(100, Math.round(Number(match[2]) / 10) * 10)
    else entry.priority = Number(match[3]) as Priority
    entry.title = match[1]
  }
  entry.title = entry.title.slice(0, titleLimit)
  return entry
}
