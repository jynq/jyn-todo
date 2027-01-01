import { useTranslate } from '../i18n/translate'

export function AppVersion() {
  const translate = useTranslate()
  return (
    <p className="version">
      {translate('version')} {__APP_VERSION__}
      <br />© {new Date().getFullYear()} Łukasz Filip Jyn. {translate('rights')}
    </p>
  )
}
