import { useState } from 'react'

import { closeLink, redeemCode, setPassword } from '../account/account-store'
import type { LinkCode } from '../account/link-code'
import { Header } from '../components/Header'
import { LanguageSelect } from '../components/LanguageSelect'
import { useTranslate, type TranslationKey } from '../i18n/translate'

const minimumLength = 10

export function PasswordScreen({ link }: { link: LinkCode }) {
  const translate = useTranslate()
  const [password, setPasswordText] = useState('')
  const [error, setError] = useState<TranslationKey | null>(null)
  const [busy, setBusy] = useState(false)
  const [redeemed, setRedeemed] = useState(false)

  /** The code works once, so it is used only after the click and never again when the password is refused. */
  const save = async () => {
    if (!redeemed) {
      const codeError = await redeemCode(link)
      if (codeError) return codeError
      setRedeemed(true)
    }
    return setPassword(password)
  }

  return (
    <div className="app">
      <Header />
      <main className="account-screen">
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setError(await save())
            setBusy(false)
          }}>
          <h1>{translate(link.type === 'invite' ? 'invitationTitle' : 'recoveryTitle')}</h1>
          <label className="field">
            {translate('passwordNew')}
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={minimumLength}
              value={password}
              onChange={(event) => setPasswordText(event.target.value)}
            />
            <small>{translate('passwordHint')}</small>
          </label>
          {error && (
            <p className="error" role="alert">
              {translate(error)}
            </p>
          )}
          <button type="submit" className="primary-button" disabled={busy}>
            {translate('savePassword')}
          </button>
          {error === 'errorLink' && (
            <button type="button" className="secondary-button" onClick={closeLink}>
              {translate('signIn')}
            </button>
          )}
        </form>
        <LanguageSelect />
      </main>
    </div>
  )
}
