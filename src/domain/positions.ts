import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing'

import { changeRow } from './rows'
import type { Synced } from './types'

export const comparePositions = (first: Synced, second: Synced) =>
  first.position < second.position ? -1 : first.position > second.position ? 1 : 0

export function lastPosition(rows: Synced[]): string {
  const highest = rows.reduce<string | null>(
    (position, row) => (position === null || row.position > position ? row.position : position),
    null,
  )
  return generateKeyBetween(highest, null)
}

/**
 * Moves a row to an index of an ordered list and returns the changed rows: usually only that row.
 * Two devices can pick the same position; then there is no room between the rows and all get new positions.
 */
export function moveRow<RowType extends Synced>(ordered: RowType[], from: number, to: number): RowType[] {
  const moved = ordered[from]
  const others = ordered.filter((_, index) => index !== from)
  const before = others[to - 1]?.position ?? null
  const after = others[to]?.position ?? null
  if (before === null || after === null || before < after) {
    return [changeRow<Synced>(moved, { position: generateKeyBetween(before, after) }) as RowType]
  }
  const positions = generateNKeysBetween(null, null, ordered.length)
  return others
    .toSpliced(to, 0, moved)
    .map((row, index) => changeRow<Synced>(row, { position: positions[index] }) as RowType)
}
