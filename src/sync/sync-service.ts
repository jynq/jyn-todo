import { create } from 'zustand'

import { onLocalChange, useData } from '../store/data-store'
import { RemoteError, supabaseRemote } from './remote'
import { synchronize } from './synchronize'

export type SyncStatus = 'local' | 'running' | 'saved' | 'offline' | 'denied' | 'failed'

export const useSync = create<{ status: SyncStatus; loaded: boolean }>(() => ({ status: 'local', loaded: true }))

let running: Promise<void> | null = null
let again = false
let lastActivity = 0

async function runSync() {
  do {
    again = false
    // Regular checks stay silent, only sending is shown.
    if (Object.keys(useData.getState().pending).length > 0) useSync.setState({ status: 'running' })
    const before = useData.getState().tables
    try {
      await synchronize(supabaseRemote)
      if (useData.getState().tables !== before) lastActivity = Date.now()
      useSync.setState({ status: 'saved', loaded: true })
    } catch (error) {
      useSync.setState({ status: error instanceof RemoteError ? error.reason : 'failed', loaded: true })
      return
    }
  } while (again)
}

/** One synchronization runs at a time. A request during it starts the next one right after. */
export function requestSync(): Promise<void> {
  again = true
  running ??= runSync().finally(() => {
    running = null
  })
  return running
}

const changeDelay = 300

/** Checks often while the app is in use, rarely when it only lies open or the server cannot be reached. */
export function pickRefreshDelay(status: SyncStatus, idleTime: number) {
  if (status === 'offline' || status === 'denied' || status === 'failed') return 30_000
  return idleTime < 5 * 60_000 ? 3000 : 60_000
}

/** There is no live channel, so changes of other devices are fetched regularly and on return. */
export function startSync() {
  let changeTimer: ReturnType<typeof setTimeout> | undefined
  let refreshTimer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  const getDelay = () => pickRefreshDelay(useSync.getState().status, Date.now() - lastActivity)

  const refresh = async () => {
    clearTimeout(refreshTimer)
    if (stopped || document.visibilityState !== 'visible') return
    await requestSync()
    clearTimeout(refreshTimer)
    if (!stopped) refreshTimer = setTimeout(() => void refresh(), getDelay())
  }
  const returnToApp = () => {
    lastActivity = Date.now()
    void refresh()
  }
  const noteActivity = () => {
    const delayBefore = getDelay()
    lastActivity = Date.now()
    if (getDelay() < delayBefore) void refresh()
  }
  const stopListening = onLocalChange(() => {
    clearTimeout(changeTimer)
    changeTimer = setTimeout(() => void requestSync(), changeDelay)
  })
  document.addEventListener('visibilitychange', returnToApp)
  window.addEventListener('focus', returnToApp)
  window.addEventListener('online', returnToApp)
  window.addEventListener('pointerdown', noteActivity)
  window.addEventListener('keydown', noteActivity)
  useSync.setState({ status: 'running', loaded: Object.keys(useData.getState().tables.tasks).length > 0 })
  returnToApp()
  return () => {
    stopped = true
    clearTimeout(changeTimer)
    clearTimeout(refreshTimer)
    stopListening()
    document.removeEventListener('visibilitychange', returnToApp)
    window.removeEventListener('focus', returnToApp)
    window.removeEventListener('online', returnToApp)
    window.removeEventListener('pointerdown', noteActivity)
    window.removeEventListener('keydown', noteActivity)
    useSync.setState({ status: 'local', loaded: true })
  }
}
