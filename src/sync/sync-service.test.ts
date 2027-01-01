import { expect, it } from 'vitest'

import { pickRefreshDelay } from './sync-service'

it('checks for changes often only while the app is in use and the server answers', () => {
  expect(pickRefreshDelay('saved', 0)).toBe(3000)
  expect(pickRefreshDelay('saved', 10 * 60_000)).toBe(60_000)
  expect(pickRefreshDelay('offline', 0)).toBe(30_000)
  expect(pickRefreshDelay('denied', 0)).toBe(30_000)
})
