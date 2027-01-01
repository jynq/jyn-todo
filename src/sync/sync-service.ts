import { create } from 'zustand'

import { onLocalChange, useData } from '../store/data-store'
import { RemoteError, supabaseRemote } from './remote'
import { synchronize } from './synchronize'

export type SyncStatus = 'local' | 'running' | 'saved' | 'offline' | 'denied' | 'failed'

export const useSync = create<{ status: SyncStatus; loaded: boolean }>(() => ({ status: 'local', loaded: true }))

let running: Promise<void> | null = null
let again = false

async function runSync() {
  do {
    again = false
    useSync.setState({ status: 'running' })
    try {
      await synchronize(supabaseRemote)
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

const changeDelay = 800
const refreshInterval = 60_000

/** There is no live channel, so changes of other devices are fetched on return and every minute. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  const refresh = () => {
    if (document.visibilityState === 'visible') void requestSync()
  }
  const stopListening = onLocalChange(() => {
    clearTimeout(timer)
    timer = setTimeout(() => void requestSync(), changeDelay)
  })
  const interval = setInterval(refresh, refreshInterval)
  document.addEventListener('visibilitychange', refresh)
  window.addEventListener('focus', refresh)
  window.addEventListener('online', refresh)
  useSync.setState({ status: 'running', loaded: Object.keys(useData.getState().tables.tasks).length > 0 })
  void requestSync()
  return () => {
    clearTimeout(timer)
    clearInterval(interval)
    stopListening()
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('focus', refresh)
    window.removeEventListener('online', refresh)
    useSync.setState({ status: 'local', loaded: true })
  }
}
