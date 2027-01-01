import { useState } from 'react'

import { continueWithoutAccount, signIn } from '../account/account-store'
import { AppVersion } from '../components/AppVersion'
import { Header } from '../components/Header'
import { LanguageSelect } from '../components/LanguageSelect'
import { useTranslate, type TranslationKey } from '../i18n/translate'

export function SignInScreen() {
  const translate = useTranslate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<TranslationKey | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div className="app">
      <Header />
      <main className="account-screen">
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            setBusy(true)
            setError(await signIn(email.trim(), password))
            setBusy(false)
          }}>
          <h1>{translate('signIn')}</h1>
          <label className="field">
            {translate('email')}
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="field">
            {translate('password')}
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {translate(error)}
            </p>
          )}
          <button type="submit" className="primary-button" disabled={busy}>
            {translate('signIn')}
          </button>
          <p className="muted">{translate('forgotPassword')}</p>
        </form>
        <section>
          <button type="button" className="secondary-button" onClick={continueWithoutAccount}>
            {translate('continueWithoutAccount')}
          </button>
          <p className="muted">{translate('continueWithoutAccountHint')}</p>
        </section>
        <LanguageSelect />
        <AppVersion />
      </main>
    </div>
  )
}
