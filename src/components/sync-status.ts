import type { TranslationKey } from '../i18n/translate'
import type { SyncStatus } from '../sync/sync-service'

export const statusKeys: Record<SyncStatus, TranslationKey> = {
  local: 'syncLocal',
  running: 'syncRunning',
  saved: 'syncSaved',
  offline: 'syncOffline',
  denied: 'syncDenied',
  failed: 'syncFailed',
}
