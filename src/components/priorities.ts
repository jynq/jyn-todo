import type { Priority } from '../domain/types'

export const priorities: Priority[] = [1, 2, 3]
export const priorityKeys = { 1: 'high', 2: 'medium', 3: 'low' } as const
