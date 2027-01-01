import { showSignIn, signOut, useAccount } from '../account/account-store'
import { supabase } from '../account/supabase'
import { useTranslate, type TranslationKey } from '../i18n/translate'
import { useSync, type SyncStatus } from '../sync/sync-service'
import { AppVersion } from './AppVersion'
import { Dialog } from './Dialog'
import { LanguageSelect } from './LanguageSelect'

const statusKeys: Record<SyncStatus, TranslationKey> = {
  local: 'syncLocal',
  running: 'syncRunning',
  saved: 'syncSaved',
  offline: 'syncOffline',
  denied: 'syncDenied',
  failed: 'syncFailed',
}

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const translate = useTranslate()
  const account = useAccount((state) => state.account)
  const status = useSync((state) => state.status)
  return (
    <Dialog title={translate('settings')} className="settings" modal onClose={onClose}>
      <LanguageSelect />
      <section>
        <h3>{translate('synchronization')}</h3>
        <p role="status">{translate(statusKeys[status])}</p>
        {account?.email && <p className="account">{account.email}</p>}
        {account?.email && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => void signOut(() => confirm(translate('signOutUnsaved')))}>
            {translate('signOut')}
          </button>
        )}
        {supabase && !account?.email && (
          <button type="button" className="secondary-button" onClick={showSignIn}>
            {translate('signIn')}
          </button>
        )}
      </section>
      <AppVersion />
    </Dialog>
  )
}
