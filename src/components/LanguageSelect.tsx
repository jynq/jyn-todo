import { chooseLanguage, languages, useLanguage, useTranslate, type Language } from '../i18n/translate'

export function LanguageSelect() {
  const translate = useTranslate()
  const language = useLanguage((state) => state.language)
  return (
    <label className="field">
      {translate('language')}
      <select value={language} onChange={(event) => chooseLanguage(event.target.value as Language)}>
        {Object.entries(languages).map(([code, { name }]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
