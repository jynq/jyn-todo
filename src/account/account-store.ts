import type { AuthError, User } from '@supabase/supabase-js'
import { create } from 'zustand'

import type { TranslationKey } from '../i18n/translate'
import { readStorage, writeStorage } from '../store/browser-storage'
import { closeData, openData, useData } from '../store/data-store'
import { resetUi } from '../store/ui-store'
import { requestSync, startSync } from '../sync/sync-service'
import { takeLinkCode, type LinkCode } from './link-code'
import { supabase } from './supabase'

export interface Account {
  id: string
  email: string | null
}

const localAccount: Account = { id: 'local', email: null }
const storageKey = 'jyn-todo-account'

export const useAccount = create<{ account: Account | null; link: LinkCode | null }>(() => ({
  account: null,
  link: null,
}))

let stopSync: (() => void) | null = null

function openAccount(account: Account) {
  stopSync?.()
  writeStorage(storageKey, JSON.stringify(account))
  resetUi()
  openData(account.id)
  useAccount.setState({ account, link: null })
  stopSync = account.id === localAccount.id ? null : startSync()
}

function closeAccount({ erase }: { erase: boolean }) {
  stopSync?.()
  stopSync = null
  writeStorage(storageKey, null)
  closeData({ erase })
  useAccount.setState({ account: null })
}

function readSavedAccount(): Account | null {
  try {
    return JSON.parse(readStorage(storageKey) ?? 'null') as Account | null
  } catch {
    return null
  }
}

export function startAccount() {
  const readLink = () => {
    const link = supabase && takeLinkCode()
    if (link) useAccount.setState({ link })
  }
  readLink()
  window.addEventListener('hashchange', readLink)
  // The saved account opens its data without a connection, even when the session has to be renewed.
  const saved = readSavedAccount()
  if (saved) openAccount(saved)
  else if (!supabase) openAccount(localAccount)
  supabase?.auth.onAuthStateChange((event) => {
    const { account } = useAccount.getState()
    if (event === 'SIGNED_OUT' && account && account.id !== localAccount.id) closeAccount({ erase: false })
  })
}

const errorKeys: Record<string, TranslationKey> = {
  invalid_credentials: 'errorCredentials',
  otp_expired: 'errorLink',
  weak_password: 'errorPassword',
  same_password: 'errorPassword',
  over_request_rate_limit: 'errorTooMany',
}

function explainError(error: AuthError): TranslationKey {
  if (error.status === 429) return 'errorTooMany'
  if (!error.status || error.status >= 502) return 'errorNetwork'
  return errorKeys[error.code ?? ''] ?? 'errorUnknown'
}

const openUser = (user: User) => openAccount({ id: user.id, email: user.email ?? null })

/** These functions return the key of an error message, or null when they succeed. */
export async function signIn(email: string, password: string): Promise<TranslationKey | null> {
  if (!supabase) return 'errorUnknown'
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return explainError(error)
  openUser(data.user)
  return null
}

export async function redeemCode(link: LinkCode): Promise<TranslationKey | null> {
  if (!supabase) return 'errorUnknown'
  const { error } = await supabase.auth.verifyOtp({ token_hash: link.code, type: link.type })
  return error ? explainError(error) : null
}

export async function setPassword(password: string): Promise<TranslationKey | null> {
  if (!supabase) return 'errorUnknown'
  const { data, error } = await supabase.auth.updateUser({ password })
  if (error) return explainError(error)
  openUser(data.user)
  return null
}

export const continueWithoutAccount = () => openAccount(localAccount)
export const closeLink = () => useAccount.setState({ link: null })

/** Leaves the data of the accountless mode in the browser. */
export const showSignIn = () => closeAccount({ erase: false })

export async function signOut(confirmLoss: () => boolean) {
  const hasPending = () => Object.keys(useData.getState().pending).length > 0
  if (hasPending()) await requestSync()
  if (hasPending() && !confirmLoss()) return
  closeAccount({ erase: true })
  await supabase?.auth.signOut({ scope: 'local' })
}
